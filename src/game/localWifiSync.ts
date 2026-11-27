import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { PlayerColor, TokenStyle } from './ludoConfig';

export interface SeatIdentity {
  playerId: string;
  name: string;
}

export type LanMessage =
  | { type: 'HELLO'; playerId: string; playerName: string }
  | { type: 'ROSTER'; peers: SeatIdentity[] }
  | {
      type: 'START_MATCH_REQUEST';
      matchId: string;
      requesterId: string;
      playerCount: 2 | 3 | 4;
      players: PlayerColor[];
      seatAssignments: Partial<Record<PlayerColor, SeatIdentity>>;
      tokenStyle: TokenStyle;
    }
  | {
      type: 'MATCH_START';
      matchId: string;
      playerCount: 2 | 3 | 4;
      players: PlayerColor[];
      seatAssignments: Partial<Record<PlayerColor, SeatIdentity>>;
      tokenStyle: TokenStyle;
    }
  | { type: 'ROLL_INTENT'; playerColor: PlayerColor; playerId: string }
  | {
      type: 'DICE_RESULT';
      matchId: string;
      seq: number;
      playerColor: PlayerColor;
      rollValue: number;
    }
  | {
      type: 'MOVE_INTENT';
      playerColor: PlayerColor;
      playerId: string;
      tokenId: string;
      rollValue: number;
    }
  | {
      type: 'MOVE_EXEC';
      matchId: string;
      seq: number;
      playerColor: PlayerColor;
      tokenId: string;
      rollValue: number;
    }
  | { type: 'REMATCH_REQUEST'; playerId: string }
  | { type: 'REMATCH'; matchId: string }
  | { type: 'EXIT_MATCH'; playerId: string };

interface LocalWifiSyncPluginInterface {
  getDeviceIdentity(): Promise<{ playerId: string; localIp: string }>;
  ensurePlayerId(): Promise<{ playerId: string; localIp: string }>;
  startSession(options: {
    playerId: string;
    playerName: string;
    hostPlayerId: string;
    isHost: boolean;
    targetIds: string[];
    manualHostIp?: string;
  }): Promise<{ started: boolean; localIp: string; tcpPort: number }>;
  stopSession(): Promise<void>;
  sendPacket(options: { payload: string }): Promise<void>;
  addListener(
    eventName: 'peerDiscovered',
    listenerFunc: (data: { playerId: string; playerName: string; ip: string; isHost: boolean }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'hostConnected',
    listenerFunc: (data: { hostIp: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'peerDisconnected',
    listenerFunc: (data: { playerId: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'message',
    listenerFunc: (data: { payload: string }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'transportError',
    listenerFunc: (data: { message: string }) => void
  ): Promise<PluginListenerHandle>;
}

const NativeLocalWifiSync = registerPlugin<LocalWifiSyncPluginInterface>('LocalWifiSync');

const WEB_DEVICE_PLAYER_ID_KEY = 'yaaron_ki_ludo_device_player_id_v1';
const BROADCAST_CHANNEL_NAME = 'yaaron_ki_ludo_lan_sync_v1';

function generateWebDevicePlayerId(): string {
  if (typeof window === 'undefined') return '100001';
  try {
    const existing = window.localStorage.getItem(WEB_DEVICE_PLAYER_ID_KEY);
    if (existing && /^\d{6}$/.test(existing)) {
      return existing;
    }
  } catch {
    // Ignore storage read failure
  }

  let randomNum = 100000 + Math.floor(Math.random() * 900000);
  try {
    if (window.crypto?.getRandomValues) {
      const buf = new Uint32Array(1);
      window.crypto.getRandomValues(buf);
      randomNum = 100000 + (buf[0] % 900000);
    }
  } catch {
    // Fallback to Math.random
  }
  const id = String(randomNum);
  try {
    window.localStorage.setItem(WEB_DEVICE_PLAYER_ID_KEY, id);
  } catch {
    // Ignore storage write failure
  }
  return id;
}

export async function ensureDevicePlayerId(): Promise<{ playerId: string; localIp: string }> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    try {
      const res = await NativeLocalWifiSync.ensurePlayerId();
      if (res?.playerId) {
        return { playerId: res.playerId, localIp: res.localIp || '' };
      }
    } catch {
      // Fallback to web storage ID if plugin call fails
    }
  }
  return { playerId: generateWebDevicePlayerId(), localIp: '' };
}

export async function getDeviceNetworkInfo(): Promise<{ playerId: string; localIp: string }> {
  if (typeof window !== 'undefined' && Capacitor.isNativePlatform()) {
    try {
      return await NativeLocalWifiSync.getDeviceIdentity();
    } catch {
      // Fallback
    }
  }
  return { playerId: generateWebDevicePlayerId(), localIp: '' };
}

export interface LanSessionCallbacks {
  onPeerDiscovered: (peer: { playerId: string; playerName: string; ip: string }) => void;
  onPeerDisconnected: (playerId: string) => void;
  onHostConnected: (hostIp: string) => void;
  onMessage: (msg: LanMessage) => void;
  onError?: (msg: string) => void;
}

class LocalWifiManager {
  private handles: PluginListenerHandle[] = [];
  private webChannel: BroadcastChannel | null = null;
  private webBeaconTimer: number | null = null;
  private isNative = false;
  private active = false;

  async start(
    params: {
      playerId: string;
      playerName: string;
      hostPlayerId: string;
      isHost: boolean;
      targetIds: string[];
      manualHostIp?: string;
    },
    callbacks: LanSessionCallbacks
  ): Promise<{ localIp: string; isNative: boolean }> {
    await this.stop();

    this.active = true;
    this.isNative = typeof window !== 'undefined' && Capacitor.isNativePlatform();

    if (this.isNative) {
      this.handles.push(
        await NativeLocalWifiSync.addListener('peerDiscovered', (data) => {
          if (!this.active) return;
          callbacks.onPeerDiscovered(data);
        })
      );
      this.handles.push(
        await NativeLocalWifiSync.addListener('hostConnected', (data) => {
          if (!this.active) return;
          callbacks.onHostConnected(data.hostIp);
        })
      );
      this.handles.push(
        await NativeLocalWifiSync.addListener('peerDisconnected', (data) => {
          if (!this.active) return;
          callbacks.onPeerDisconnected(data.playerId);
        })
      );
      this.handles.push(
        await NativeLocalWifiSync.addListener('message', (data) => {
          if (!this.active || !data?.payload) return;
          try {
            const parsed = JSON.parse(data.payload) as LanMessage;
            callbacks.onMessage(parsed);
          } catch {
            // Ignore malformed LAN frame
          }
        })
      );
      this.handles.push(
        await NativeLocalWifiSync.addListener('transportError', (data) => {
          if (!this.active) return;
          callbacks.onError?.(data.message);
        })
      );

      const started = await NativeLocalWifiSync.startSession(params);
      return { localIp: started.localIp || '', isNative: true };
    }

    // Browser / preview fallback using BroadcastChannel for server-free tab testing
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      this.webChannel = channel;
      channel.onmessage = (event: MessageEvent) => {
        if (!this.active) return;
        const envelope = event.data as
          | { kind: 'BEACON'; playerId: string; playerName: string; isHost: boolean }
          | { kind: 'MSG'; senderId: string; targetHostId: string; payload: LanMessage };
        if (!envelope) return;

        if (envelope.kind === 'BEACON') {
          if (envelope.playerId && envelope.playerId !== params.playerId) {
            callbacks.onPeerDiscovered({
              playerId: envelope.playerId,
              playerName: envelope.playerName,
              ip: 'local-browser',
            });
            if (!params.isHost && envelope.playerId === params.hostPlayerId) {
              callbacks.onHostConnected('local-browser');
              channel.postMessage({
                kind: 'MSG',
                senderId: params.playerId,
                targetHostId: params.hostPlayerId,
                payload: {
                  type: 'HELLO',
                  playerId: params.playerId,
                  playerName: params.playerName,
                },
              });
            }
          }
        } else if (envelope.kind === 'MSG') {
          if (envelope.senderId === params.playerId) return;
          callbacks.onMessage(envelope.payload);
        }
      };

      const sendBeacon = () => {
        channel.postMessage({
          kind: 'BEACON',
          playerId: params.playerId,
          playerName: params.playerName,
          isHost: params.isHost,
        });
      };
      sendBeacon();
      this.webBeaconTimer = window.setInterval(sendBeacon, 700);
    }

    return { localIp: 'Wi-Fi / Browser LAN', isNative: false };
  }

  async send(msg: LanMessage, senderId: string, hostPlayerId: string): Promise<void> {
    if (!this.active) return;
    if (this.isNative) {
      await NativeLocalWifiSync.sendPacket({ payload: JSON.stringify(msg) });
      return;
    }
    if (this.webChannel) {
      this.webChannel.postMessage({
        kind: 'MSG',
        senderId,
        targetHostId: hostPlayerId,
        payload: msg,
      });
    }
  }

  async stop(): Promise<void> {
    this.active = false;
    for (const handle of this.handles) {
      try {
        await handle.remove();
      } catch {
        // Ignore cleanup errors
      }
    }
    this.handles = [];

    if (this.webBeaconTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.webBeaconTimer);
      this.webBeaconTimer = null;
    }
    if (this.webChannel) {
      this.webChannel.close();
      this.webChannel = null;
    }
    if (this.isNative) {
      try {
        await NativeLocalWifiSync.stopSession();
      } catch {
        // Ignore stop errors
      }
    }
  }
}

export const localWifiManager = new LocalWifiManager();
