"use client";

import React, { useState } from "react";
import { generateKey, encryptData, exportKey } from "@/lib/crypto-client";

export default function SecureUpload() {
    const [uploading, setUploading] = useState(false);

    async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try{
            //Generate a session key
            const key = await generateKey();
            const fileBuffer = await file.arrayBuffer();

            //Encrypt the file
            const { ciphertext: fileCipher, iv, ivBase64} = await encryptData(key, fileBuffer);

            //Encrypt filename using SAME iv
            const {ciphertext: nameCipher} = await encryptData(key, file.name);

            //Convert encrypted filename to base64 for storage
            const filenameCipher = Buffer.from(nameCipher).toString("base64");
            const encFileKey = await exportKey(key);

            //Get Presigned URL
            const presignRes = await fetch("/api/pfiles/resign-upload", {
                method: "POST",
                body: JSON.stringify({
                    filename: filenameCipher,
                    contentType: "application/octet-stream",
                    contentLength: fileCipher.byteLength,
                }),
            });
                const { uploadUrl, objectKey } = await presignRes.json();

            //Upload the encrypted file to S3
            await fetch(uploadUrl, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/octet-stream",
                },
                body: fileCipher,
            });

            //Save Medatata to DB
            await fetch("/api/files/upload", {
                method: "POST",
                body: JSON.stringify({
                    filename: file.name,
                    mimeType: file.type,
                    size: file.size,
                    iv,
                    filenameCipher,
                    notesCipher: "",
                })
            });

            alert("File uploaded successfully!");
        } catch (error) {
            console.error("Upload failed", error);
            alert("File upload failed.");
        } finally {
            setUploading(false);
        }
    }

    return (
        <div className="p-4 border rounded shadow-sm">
            <h3 className="text-lg font-bold mb-2">Secure Upload</h3>
            <input 
                type="file" 
                onChange={handleFileChange} 
                disabled={uploading} 
                aria-label = "Secure File Upload"
                className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100"
            />
            {uploading && <p className="text-sm mt-2 text-blue-600">Encrypting & Uploading...</p>}
        </div>
    );

        }