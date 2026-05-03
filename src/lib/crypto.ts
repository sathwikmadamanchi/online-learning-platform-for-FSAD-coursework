export class SecureTracker {
  private static keyPair: CryptoKeyPair | null = null;

  private static async initKeys() {
    if (this.keyPair) return;
    this.keyPair = await window.crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
  }

  private static async exportPublicKey(): Promise<string> {
    if (!this.keyPair) await this.initKeys();
    const exported = await window.crypto.subtle.exportKey('spki', this.keyPair!.publicKey);
    return btoa(String.fromCharCode(...new Uint8Array(exported)));
  }

  private static async signMessage(message: string): Promise<string> {
    if (!this.keyPair) await this.initKeys();
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    const signature = await window.crypto.subtle.sign(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      this.keyPair!.privateKey,
      data
    );
    return btoa(String.fromCharCode(...new Uint8Array(signature)));
  }

  public static async createTrackingPayload(userId: string, action: string, materialId: string) {
    await this.initKeys();
    const timestamp = Date.now();
    const message = `${userId}:${action}:${materialId}:${timestamp}`;
    const signature = await this.signMessage(message);
    const publicKey = await this.exportPublicKey();
    return { userId, action, materialId, timestamp, signature, publicKey };
  }
}
