export type P2PState = 
  | 'IDLE'
  | 'SCANNING'
  | 'DISCOVERED'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'DISCONNECTED'
  | 'ERROR';

export interface Peer {
  id: string;
  name: string;
}

export interface ConnectionInfo {
  connected: boolean;
  isGroupOwner: boolean;
  ownerAddress: string;
}

export interface P2PMessage {
  message: string;
  sender: string;
  timestamp: number;
  status?: 'SENT' | 'FAILED' | 'RECEIVED';
}
