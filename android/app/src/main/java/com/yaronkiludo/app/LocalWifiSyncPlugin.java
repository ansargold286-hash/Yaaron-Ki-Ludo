package com.yaronkiludo.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.DhcpInfo;
import android.net.wifi.WifiManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "LocalWifiSync")
public class LocalWifiSyncPlugin extends Plugin {
    private static final String PREFS_NAME = "yaaron_ki_ludo_prefs";
    private static final String KEY_PLAYER_ID = "device_player_id";
    private static final int UDP_DISCOVERY_PORT = 45891;
    private static final int TCP_GAME_PORT = 45892;

    private final AtomicBoolean running = new AtomicBoolean(false);
    private final AtomicBoolean connectingToHost = new AtomicBoolean(false);

    private volatile String myPlayerId = "";
    private volatile String myPlayerName = "Player";
    private volatile String hostPlayerId = "";
    private volatile String manualHostIp = "";
    private volatile boolean isHost = false;
    private final Set<String> targetIds = Collections.synchronizedSet(new HashSet<>());

    private volatile DatagramSocket udpSocket;
    private volatile ServerSocket tcpServer;
    private volatile Socket clientToHostSocket;
    private volatile BufferedWriter clientToHostWriter;
    private volatile WifiManager.MulticastLock multicastLock;

    private final CopyOnWriteArrayList<ClientPeer> hostClientPeers = new CopyOnWriteArrayList<>();
    private final Map<String, String> discoveredIpByPlayerId = new ConcurrentHashMap<>();

    private volatile ScheduledExecutorService beaconExecutor;
    private volatile ExecutorService ioExecutor;

    private static final class ClientPeer {
        final Socket socket;
        final BufferedWriter writer;
        volatile String playerId = "";

        ClientPeer(Socket socket, BufferedWriter writer) {
            this.socket = socket;
            this.writer = writer;
        }
    }

    @PluginMethod
    public void getDeviceIdentity(PluginCall call) {
        String playerId = getOrCreateDevicePlayerId();
        String localIp = detectLocalIpv4Address();
        JSObject ret = new JSObject();
        ret.put("playerId", playerId);
        ret.put("localIp", localIp);
        call.resolve(ret);
    }

    @PluginMethod
    public void ensurePlayerId(PluginCall call) {
        String playerId = getOrCreateDevicePlayerId();
        JSObject ret = new JSObject();
        ret.put("playerId", playerId);
        ret.put("localIp", detectLocalIpv4Address());
        call.resolve(ret);
    }

    @PluginMethod
    public void startSession(PluginCall call) {
        String playerId = call.getString("playerId", getOrCreateDevicePlayerId());
        String playerName = call.getString("playerName", "Player");
        String hostId = call.getString("hostPlayerId", "");
        String hostIpOverride = call.getString("manualHostIp", "");
        boolean hosting = Boolean.TRUE.equals(call.getBoolean("isHost", false));

        Set<String> targets = new HashSet<>();
        try {
            JSONArray arr = call.getArray("targetIds");
            if (arr != null) {
                for (int i = 0; i < arr.length(); i++) {
                    String id = arr.optString(i, "").trim();
                    if (!id.isEmpty()) targets.add(id);
                }
            }
        } catch (Exception ignored) {
        }

        stopInternal();

        this.myPlayerId = playerId != null ? playerId.trim() : "";
        this.myPlayerName = playerName != null && !playerName.trim().isEmpty() ? playerName.trim() : "Player";
        this.hostPlayerId = hostId != null ? hostId.trim() : "";
        this.manualHostIp = hostIpOverride != null ? hostIpOverride.trim() : "";
        this.isHost = hosting;
        this.targetIds.clear();
        this.targetIds.addAll(targets);
        this.discoveredIpByPlayerId.clear();

        running.set(true);
        ioExecutor = Executors.newCachedThreadPool();
        beaconExecutor = Executors.newSingleThreadScheduledExecutor();

        acquireMulticastLock();
        startUdpDiscovery();
        if (this.isHost) {
            startTcpHostServer();
        } else if (!this.manualHostIp.isEmpty()) {
            connectToHostIp(this.manualHostIp);
        }

        JSObject ret = new JSObject();
        ret.put("started", true);
        ret.put("localIp", detectLocalIpv4Address());
        ret.put("tcpPort", TCP_GAME_PORT);
        call.resolve(ret);
    }

    @PluginMethod
    public void stopSession(PluginCall call) {
        stopInternal();
        call.resolve();
    }

    @PluginMethod
    public void sendPacket(PluginCall call) {
        String payload = call.getString("payload", "");
        if (payload == null || payload.isEmpty() || !running.get()) {
            call.resolve();
            return;
        }
        ExecutorService exec = ioExecutor;
        if (exec == null || exec.isShutdown()) {
            call.resolve();
            return;
        }
        exec.execute(() -> writePayloadToNetwork(payload));
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        stopInternal();
        super.handleOnDestroy();
    }

    private String getOrCreateDevicePlayerId() {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String existing = prefs.getString(KEY_PLAYER_ID, "");
        if (existing != null && !existing.isEmpty()) {
            return existing;
        }

        String androidId = "";
        try {
            androidId = Settings.Secure.getString(ctx.getContentResolver(), Settings.Secure.ANDROID_ID);
        } catch (Exception ignored) {
        }
        String seed = (androidId != null && !androidId.trim().isEmpty())
            ? ("YKL:" + androidId.trim())
            : ("YKL:" + UUID.randomUUID().toString());

        String generated = deriveSixDigitId(seed);
        prefs.edit().putString(KEY_PLAYER_ID, generated).apply();
        return generated;
    }

    private String deriveSixDigitId(String seed) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(seed.getBytes(StandardCharsets.UTF_8));
            int raw = ((digest[0] & 0x7F) << 24)
                | ((digest[1] & 0xFF) << 16)
                | ((digest[2] & 0xFF) << 8)
                | (digest[3] & 0xFF);
            int sixDigit = 100000 + (raw % 900000);
            return String.valueOf(sixDigit);
        } catch (Exception e) {
            int fallback = 100000 + Math.abs(seed.hashCode() % 900000);
            return String.valueOf(fallback);
        }
    }

    private void acquireMulticastLock() {
        try {
            WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wifi != null && multicastLock == null) {
                multicastLock = wifi.createMulticastLock("YaaronKiLudoLanLock");
                multicastLock.setReferenceCounted(false);
                multicastLock.acquire();
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseMulticastLock() {
        try {
            if (multicastLock != null && multicastLock.isHeld()) {
                multicastLock.release();
            }
        } catch (Exception ignored) {
        }
        multicastLock = null;
    }

    private void startUdpDiscovery() {
        ExecutorService exec = ioExecutor;
        if (exec != null) {
            exec.execute(() -> {
                try {
                    DatagramSocket sock = new DatagramSocket(null);
                    sock.setReuseAddress(true);
                    sock.setBroadcast(true);
                    sock.bind(new InetSocketAddress(UDP_DISCOVERY_PORT));
                    sock.setSoTimeout(1500);
                    udpSocket = sock;

                    byte[] buf = new byte[1024];
                    while (running.get() && !sock.isClosed()) {
                        try {
                            DatagramPacket packet = new DatagramPacket(buf, buf.length);
                            sock.receive(packet);
                            String text = new String(
                                packet.getData(),
                                packet.getOffset(),
                                packet.getLength(),
                                StandardCharsets.UTF_8
                            );
                            handleDiscoveryDatagram(text, packet.getAddress().getHostAddress());
                        } catch (java.net.SocketTimeoutException ignored) {
                        } catch (Exception e) {
                            if (!running.get()) break;
                        }
                    }
                } catch (Exception e) {
                    emitTransportError("LAN discovery unavailable: " + e.getMessage());
                }
            });
        }

        ScheduledExecutorService sched = beaconExecutor;
        if (sched != null) {
            sched.scheduleAtFixedRate(
                this::broadcastDiscoveryBeacon,
                0,
                700,
                TimeUnit.MILLISECONDS
            );
        }
    }

    private void broadcastDiscoveryBeacon() {
        if (!running.get()) return;
        DatagramSocket sock = udpSocket;
        if (sock == null || sock.isClosed()) return;

        try {
            String myIp = detectLocalIpv4Address();
            JSONObject beacon = new JSONObject();
            beacon.put("app", "YKL_V1");
            beacon.put("playerId", myPlayerId);
            beacon.put("playerName", myPlayerName);
            beacon.put("ip", myIp);
            beacon.put("tcpPort", TCP_GAME_PORT);
            beacon.put("isHost", isHost);
            byte[] data = beacon.toString().getBytes(StandardCharsets.UTF_8);

            Set<String> targets = collectBroadcastAndGatewayIps();
            if (!manualHostIp.isEmpty()) {
                targets.add(manualHostIp);
            }
            for (String peerIp : discoveredIpByPlayerId.values()) {
                if (peerIp != null && !peerIp.isEmpty()) targets.add(peerIp);
            }

            for (String addrStr : targets) {
                try {
                    InetAddress addr = InetAddress.getByName(addrStr);
                    DatagramPacket pkt = new DatagramPacket(data, data.length, addr, UDP_DISCOVERY_PORT);
                    sock.send(pkt);
                } catch (Exception ignored) {
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void handleDiscoveryDatagram(String jsonText, String senderIp) {
        if (!running.get() || senderIp == null || senderIp.isEmpty()) return;
        try {
            JSONObject obj = new JSONObject(jsonText);
            if (!"YKL_V1".equals(obj.optString("app"))) return;
            String remoteId = obj.optString("playerId", "").trim();
            String remoteName = obj.optString("playerName", "Friend");
            boolean remoteIsHost = obj.optBoolean("isHost", false);
            if (remoteId.isEmpty() || remoteId.equals(myPlayerId)) return;

            discoveredIpByPlayerId.put(remoteId, senderIp);

            JSObject peerEvent = new JSObject();
            peerEvent.put("playerId", remoteId);
            peerEvent.put("playerName", remoteName);
            peerEvent.put("ip", senderIp);
            peerEvent.put("isHost", remoteIsHost);
            notifyListeners("peerDiscovered", peerEvent);

            if (!isHost && remoteId.equals(hostPlayerId)) {
                Socket current = clientToHostSocket;
                if (current == null || current.isClosed() || !current.isConnected()) {
                    connectToHostIp(senderIp);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void startTcpHostServer() {
        ExecutorService exec = ioExecutor;
        if (exec == null) return;

        exec.execute(() -> {
            try {
                ServerSocket server = new ServerSocket();
                server.setReuseAddress(true);
                server.bind(new InetSocketAddress(TCP_GAME_PORT));
                tcpServer = server;

                while (running.get() && !server.isClosed()) {
                    try {
                        Socket client = server.accept();
                        client.setTcpNoDelay(true);
                        BufferedWriter writer = new BufferedWriter(
                            new OutputStreamWriter(client.getOutputStream(), StandardCharsets.UTF_8)
                        );
                        ClientPeer peer = new ClientPeer(client, writer);
                        hostClientPeers.add(peer);
                        exec.execute(() -> readFromHostClient(peer));
                    } catch (Exception e) {
                        if (!running.get()) break;
                    }
                }
            } catch (Exception e) {
                emitTransportError("Host socket failed: " + e.getMessage());
            }
        });
    }

    private void readFromHostClient(ClientPeer peer) {
        try (BufferedReader reader = new BufferedReader(
            new InputStreamReader(peer.socket.getInputStream(), StandardCharsets.UTF_8)
        )) {
            String line;
            while (running.get() && (line = reader.readLine()) != null) {
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;
                try {
                    JSONObject msg = new JSONObject(trimmed);
                    String pid = msg.optString("playerId", "").trim();
                    if (!pid.isEmpty()) {
                        peer.playerId = pid;
                    }
                } catch (Exception ignored) {
                }
                JSObject ev = new JSObject();
                ev.put("payload", trimmed);
                notifyListeners("message", ev);
            }
        } catch (Exception ignored) {
        } finally {
            hostClientPeers.remove(peer);
            try {
                peer.socket.close();
            } catch (Exception ignored) {
            }
            if (!peer.playerId.isEmpty() && running.get()) {
                JSObject disc = new JSObject();
                disc.put("playerId", peer.playerId);
                notifyListeners("peerDisconnected", disc);
            }
        }
    }

    private void connectToHostIp(String hostIp) {
        if (!running.get() || hostIp == null || hostIp.isEmpty()) return;
        if (!connectingToHost.compareAndSet(false, true)) return;

        ExecutorService exec = ioExecutor;
        if (exec == null) {
            connectingToHost.set(false);
            return;
        }

        exec.execute(() -> {
            try {
                Socket existing = clientToHostSocket;
                if (existing != null && !existing.isClosed() && existing.isConnected()) {
                    connectingToHost.set(false);
                    return;
                }

                Socket sock = new Socket();
                sock.connect(new InetSocketAddress(hostIp, TCP_GAME_PORT), 3000);
                sock.setTcpNoDelay(true);
                BufferedWriter writer = new BufferedWriter(
                    new OutputStreamWriter(sock.getOutputStream(), StandardCharsets.UTF_8)
                );
                clientToHostSocket = sock;
                clientToHostWriter = writer;
                connectingToHost.set(false);

                JSONObject hello = new JSONObject();
                hello.put("type", "HELLO");
                hello.put("playerId", myPlayerId);
                hello.put("playerName", myPlayerName);
                writer.write(hello.toString());
                writer.newLine();
                writer.flush();

                JSObject connEv = new JSObject();
                connEv.put("hostIp", hostIp);
                notifyListeners("hostConnected", connEv);

                try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(sock.getInputStream(), StandardCharsets.UTF_8)
                )) {
                    String line;
                    while (running.get() && (line = reader.readLine()) != null) {
                        String trimmed = line.trim();
                        if (trimmed.isEmpty()) continue;
                        JSObject ev = new JSObject();
                        ev.put("payload", trimmed);
                        notifyListeners("message", ev);
                    }
                }
            } catch (Exception ignored) {
            } finally {
                connectingToHost.set(false);
                try {
                    if (clientToHostSocket != null) clientToHostSocket.close();
                } catch (Exception ignored) {
                }
                clientToHostSocket = null;
                clientToHostWriter = null;
                if (running.get() && !hostPlayerId.isEmpty()) {
                    JSObject disc = new JSObject();
                    disc.put("playerId", hostPlayerId);
                    notifyListeners("peerDisconnected", disc);
                }
            }
        });
    }

    private void writePayloadToNetwork(String payload) {
        if (isHost) {
            for (ClientPeer peer : hostClientPeers) {
                try {
                    synchronized (peer.writer) {
                        peer.writer.write(payload);
                        peer.writer.newLine();
                        peer.writer.flush();
                    }
                } catch (Exception e) {
                    hostClientPeers.remove(peer);
                }
            }
        } else {
            BufferedWriter writer = clientToHostWriter;
            if (writer != null) {
                try {
                    synchronized (writer) {
                        writer.write(payload);
                        writer.newLine();
                        writer.flush();
                    }
                } catch (Exception ignored) {
                }
            }
        }
    }

    private void emitTransportError(String message) {
        JSObject ev = new JSObject();
        ev.put("message", message);
        notifyListeners("transportError", ev);
    }

    private void stopInternal() {
        running.set(false);
        connectingToHost.set(false);

        if (beaconExecutor != null) {
            beaconExecutor.shutdownNow();
            beaconExecutor = null;
        }
        if (udpSocket != null) {
            try {
                udpSocket.close();
            } catch (Exception ignored) {
            }
            udpSocket = null;
        }
        if (tcpServer != null) {
            try {
                tcpServer.close();
            } catch (Exception ignored) {
            }
            tcpServer = null;
        }
        if (clientToHostSocket != null) {
            try {
                clientToHostSocket.close();
            } catch (Exception ignored) {
            }
            clientToHostSocket = null;
            clientToHostWriter = null;
        }
        for (ClientPeer peer : hostClientPeers) {
            try {
                peer.socket.close();
            } catch (Exception ignored) {
            }
        }
        hostClientPeers.clear();
        discoveredIpByPlayerId.clear();

        if (ioExecutor != null) {
            ioExecutor.shutdownNow();
            ioExecutor = null;
        }
        releaseMulticastLock();
    }

    private String detectLocalIpv4Address() {
        try {
            List<NetworkInterface> interfaces = Collections.list(NetworkInterface.getNetworkInterfaces());
            String fallback = "";
            for (NetworkInterface nif : interfaces) {
                if (!nif.isUp() || nif.isLoopback()) continue;
                String name = nif.getName() != null ? nif.getName().toLowerCase(Locale.US) : "";
                boolean isWifiOrAp = name.contains("wlan") || name.contains("ap") || name.contains("swlan") || name.contains("eth");
                Enumeration<InetAddress> addrs = nif.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress addr = addrs.nextElement();
                    if (addr instanceof Inet4Address && !addr.isLoopbackAddress() && addr.isSiteLocalAddress()) {
                        String hostAddr = addr.getHostAddress();
                        if (hostAddr != null) {
                            if (isWifiOrAp) return hostAddr;
                            if (fallback.isEmpty()) fallback = hostAddr;
                        }
                    }
                }
            }
            return fallback;
        } catch (Exception e) {
            return "";
        }
    }

    @SuppressWarnings("deprecation")
    private Set<String> collectBroadcastAndGatewayIps() {
        Set<String> result = new HashSet<>();
        result.add("255.255.255.255");
        // Common Android / Windows hotspot host IPs
        result.add("192.168.43.1");
        result.add("192.168.137.1");
        result.add("192.168.49.1");
        result.add("192.168.1.1");
        result.add("192.168.0.1");

        try {
            WifiManager wifi = (WifiManager) getContext().getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wifi != null) {
                DhcpInfo dhcp = wifi.getDhcpInfo();
                if (dhcp != null && dhcp.gateway != 0) {
                    int gw = dhcp.gateway;
                    String gwIp = String.format(
                        Locale.US,
                        "%d.%d.%d.%d",
                        gw & 0xff,
                        (gw >> 8) & 0xff,
                        (gw >> 16) & 0xff,
                        (gw >> 24) & 0xff
                    );
                    result.add(gwIp);
                }
            }
        } catch (Exception ignored) {
        }

        try {
            List<NetworkInterface> interfaces = Collections.list(NetworkInterface.getNetworkInterfaces());
            for (NetworkInterface nif : interfaces) {
                if (!nif.isUp() || nif.isLoopback()) continue;
                for (InterfaceAddress ia : nif.getInterfaceAddresses()) {
                    InetAddress broadcast = ia.getBroadcast();
                    if (broadcast instanceof Inet4Address && broadcast.getHostAddress() != null) {
                        result.add(broadcast.getHostAddress());
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return result;
    }
}
