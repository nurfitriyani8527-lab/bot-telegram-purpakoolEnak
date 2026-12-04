const { TelegramClient } = require("telegram");
const { StringSession } = require("telegram/sessions");

const apiId = Number(process.env.API_ID);
const apiHash = process.env.API_HASH;
const sessionData = process.env.SESSION || "";
console.log("API_ID:", process.env.API_ID ? "ADA" : "KOSONG");
console.log("API_HASH:", process.env.API_HASH ? "ADA" : "KOSONG");
console.log("SESSION:", process.env.SESSION ? "ADA" : "KOSONG");


const client = new TelegramClient(
    new StringSession(sessionData),
    apiId,
    apiHash,
    {
        connectionRetries: 5,
        useWSS: true
    }
);

module.exports = { client, sessionData };