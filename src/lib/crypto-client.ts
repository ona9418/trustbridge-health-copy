//Generate a random AES-GCM key
export async function generateKey(): Promise<CryptoKey> {
    return window.crypto.subtle.generateKey({
      name: "AES-GCM",
      length: 256,
    }, true,
    ["encrypt", "decrypt"]
  );
}

//Encrypt data
export async function encryptData(key: CryptoKey, data: BufferSource | string, existingIv?: Uint8Array) {
    const iv = existingIv || window.crypto.getRandomValues(new Uint8Array(12));

    let encodedData: BufferSource;
    if (typeof data === "string") {
      encodedData = new TextEncoder().encode(data);
    } else {
      encodedData = data;
    }

    const ciphertext = await window.crypto.subtle.encrypt(
        {name: "AES-GCM", iv: iv as BufferSource},
        key,
        encodedData
    );

    return { 
        ciphertext,
        iv,
        ivBase64: Buffer.from(iv).toString("base64"),
    };
}


export async function exportKey(key: CryptoKey): Promise<string> {
    const rawKey = await window.crypto.subtle.exportKey("raw", key);
    return Buffer.from(rawKey).toString("base64");
}