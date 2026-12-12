const { NewMessage } = require("telegram/events");
const { utils } = require("telegram");
const { client } = require("../config/telegram");
const { database } = require("../config/database");

const wtbCollection = database.collection("wtb");

const activeSearches = new Map();
const processedMessages = new Map();

let listenerRegistered = false;
let notifyOwner = null;

const OFFLINE_DAYS = 2;
const HISTORY_LIMIT = 100;

// Dipanggil controller untuk mengirim notifikasi melalui bot Telegraf.
function setWtbNotifier(callback) {
    notifyOwner = callback;
}

// toleransi typo 1 huruf
function levenshtein(a, b) {
    const dp = Array.from(
        { length: a.length + 1 },
        () => []
    );

    for (let i = 0; i <= a.length; i++) dp[i][0] = i;
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1;

            dp[i][j] = Math.min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + cost
            );
        }
    }

    return dp[a.length][b.length];
}

// toleransi typo sedikit untuk pencarian nama pet
function isSimilarPet(requestedWords, lineWords) {
    if (requestedWords.length > lineWords.length) return false;

    for (let i = 0; i < requestedWords.length; i++) {
        const requested = requestedWords[i];
        const actual = lineWords[i];

        // Prefix seperti FR, F, R, NP harus sama persis.
        if (i === 0 && requested.length <= 2) {
            if (requested !== actual) return false;
            continue;
        }

        // Nama pet boleh berbeda maksimal satu huruf.
        if (requested === actual) continue;

        if (
            requested.length < 5 ||
            levenshtein(requested, actual) > 1
        ) {
            return false;
        }
    }

    return true;
}


function normalizeText(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function normalizePetName(pet) {
    return normalizeText(pet);
}


function parsePrice(value) {
    if (!value) return null;

    const match = String(value)
        .toLowerCase()
        .trim()
        .match(/^(\d+(?:[.,]\d+)?)\s*(k|rb|ribu|m|jt|juta)$/);

    if (!match) return null;

    let numberText = match[1];
    const unit = match[2];

    // Titik/koma dengan tiga angka di belakangnya
    // dianggap pemisah ribuan.
    if (/[.,]\d+$/.test(numberText)) {
        numberText = numberText.replace(/[.,]/g, "");
    } else {
        numberText = numberText.replace(",", ".");
    }

    const number = Number(numberText);

    if (!Number.isFinite(number)) return null;

    if (["m", "jt", "juta"].includes(unit)) {
        return number * 1000;
    }

    return number;
}


function isWtsMessage(text) {
    return /\bwts\b/i.test(text);
}

// Mencari harga yang berada pada baris pet yang cocok.
function findMatchingPetPrice(message, requestedPet) {
    const lines = String(message || "")
        .split(/\r?\n/)
        .map(line => normalizeText(line))
        .filter(Boolean);

    const requested = normalizePetName(requestedPet);

    // Contoh input: "fr frost dragon"
    const requestedWords = requested.split(" ");

    if (requestedWords.length < 2) return null;

    for (const line of lines) {
        // Pet harus muncul secara berurutan dalam baris yang sama.
        const lineWords = line.split(" ");

        if (!isSimilarPet(requestedWords, lineWords)) {
            continue;
        }

        // Ambil harga dari baris yang sama.
        const priceMatch = line.match(
            /(\d+(?:[.,]\d+)?)\s*(k|rb|ribu|m|jt|juta)\b/i
        );

        if (!priceMatch) continue;

        const price = parsePrice(priceMatch[0]);

        if (price !== null) {
            return {
                matchedLine: line,
                price
            };
        }
    }

    return null;
}


function getMessageKey(message) {
    const peer = message.peerId;
    const chatId = peer ? utils.getPeerId(peer).toString() : "unknown";

    return `${chatId}:${message.id}`;
}

function isWithinTwoDays(message) {
    const cutoff = Math.floor(
        (Date.now() - OFFLINE_DAYS * 24 * 60 * 60 * 1000) / 1000
    );

    return Number(message.date || 0) >= cutoff;
}


async function sendResult(search, message, groupName, price) {
    let messageLink = "Link tidak tersedia";

    try {
        const peer = message.peerId;

        if (peer.className === "PeerChannel") {
            const channelId = peer.channelId.toString();

            // Ambil informasi grup/channel
            const entity = await client.getEntity(peer);

            if (entity.username) {
                // Grup publik
                messageLink = `https://t.me/${entity.username}/${message.id}`;
            } else {
                // Grup private
                messageLink = `https://t.me/c/${channelId}/${message.id}`;
            }
        }
    } catch (error) {
        console.error("Gagal membuat link pesan:", error.message);
    }

    const resultText =
        `🎯 WTB DITEMUKAN!\n\n` +
        `ID: ${search.id}\n` +
        `Pet: ${search.pet}\n` +
        `Budget: ${search.budgetLabel}\n` +
        `Grup: ${groupName}\n\n` +
        `Postingan:\n${message.message || "(media tanpa teks)"}\n\n` +
        `Link: ${messageLink}`;

    if (notifyOwner) {
        await notifyOwner(resultText);
    }

    await wtbCollection.updateOne(
        { id: search.id },
        {
            $set: {
                status: "found",
                foundAt: new Date(),
                result: {
                    group: groupName,
                    messageId: message.id,
                    text: message.message || "",
                    link: messageLink,
                    price
                }
            }
        }
    );

    activeSearches.delete(search.id);
    processedMessages.delete(search.id);
}



async function checkMessage(message, groupName) {
    if (!message || !message.message) return;

    const messageKey = getMessageKey(message);

    for (const search of activeSearches.values()) {
        const processed = processedMessages.get(search.id);

        if (processed.has(messageKey)) continue;
        processed.add(messageKey);

        // Pesan harus berupa postingan WTS.
        if (!isWtsMessage(message.message)) continue;
        console.log("MEMERIKSA PESAN:", message.message);
        console.log("PET DICARI:", search.pet);
        // Cari pet dan harga dalam baris yang sama.
        const match = findMatchingPetPrice(
            message.message,
            search.pet
        );
        console.log("HASIL MATCH:", match);

        if (!match) continue;

        // Harga seller tidak boleh melebihi budget.
        if (match.price > search.budget) continue;

        await sendResult(
            search,
            message,
            groupName,
            match.price
        );
    }
}

const watchedGroups = new Map();

function registerWtbListener() {
    if (listenerRegistered) return;

    listenerRegistered = true;

    client.addEventHandler(async event => {
        try {
            const message = event.message;
            if (!message || !message.peerId) return;

            const chatId = utils.getPeerId(message.peerId).toString();
            const groupName = watchedGroups.get(chatId);

            if (!groupName) return;

            await checkMessage(message, groupName);
        } catch (error) {
            console.error("WTB listener error:", error);
        }
    }, new NewMessage({ incoming: true }));
}

async function scanHistory(search, groupMap) {
    const cutoff = Math.floor(
        (Date.now() - OFFLINE_DAYS * 24 * 60 * 60 * 1000) / 1000
    );

    for (const [chatId, groupName] of groupMap.entries()) {
        if (!activeSearches.has(search.id)) return;

        try {
            const entity = await client.getEntity(groupName);
            let offsetId = 0;

            while (activeSearches.has(search.id)) {
                const messages = await client.getMessages(entity, {
                    limit: HISTORY_LIMIT,
                    ...(offsetId ? { offsetId } : {})
                });

                if (!messages.length) break;

                let reachedCutoff = false;

                for (const message of messages) {
                    if (!message || !message.id) continue;

                    if (!isWithinTwoDays(message)) {
                        reachedCutoff = true;
                        continue;
                    }

                    await checkMessage(message, groupName);

                    if (!activeSearches.has(search.id)) return;
                }

                offsetId = messages[messages.length - 1].id;

                if (reachedCutoff || messages.length < HISTORY_LIMIT) {
                    break;
                }
            }
        } catch (error) {
            console.error(`Gagal scan grup ${groupName}:`, error.message);
        }
    }
}

async function startWtbSearch(search) {
    const groups = require("../state/botState").botState.groups;

    const groupMap = new Map();

    for (const group of groups) {
        try {
            const entity = await client.getEntity(group);
            const chatId = utils.getPeerId(entity).toString();

            groupMap.set(chatId, group);
        } catch (error) {
            console.error(`Tidak bisa mengakses grup ${group}:`, error.message);
        }
    }

    for (const [chatId, groupName] of groupMap.entries()) {
        watchedGroups.set(chatId, groupName);
    }

    registerWtbListener();

    if (groupMap.size === 0) {
        throw new Error("Tidak ada grup target yang bisa diakses.");
    }

    activeSearches.set(search.id, search);
    processedMessages.set(search.id, new Set());

    registerWtbListener(groupMap);

    // Scan berjalan di background, tidak menahan controller.
    scanHistory(search, groupMap).catch(error => {
        console.error("WTB history scan error:", error);
    });
}

function stopWtbSearch(id) {
    if (id) {
        activeSearches.delete(id);
        processedMessages.delete(id);
        return;
    }

    activeSearches.clear();
    processedMessages.clear();
}

module.exports = {
    setWtbNotifier,
    startWtbSearch,
    stopWtbSearch,
    wtbCollection,
    activeSearches
};
