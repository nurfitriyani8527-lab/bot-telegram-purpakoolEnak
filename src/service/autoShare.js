const { client } = require("../config/telegram");
const { botState } = require("../state/botState");

const { getJakartaHour } = require("../utils/jakartaHour");
const { sleep } = require("../utils/sleep");
const { forwardError } = require("../utils/forwardError");
const { sendNotification } = require("./notification");

async function autoShare(event, msg, userId) {
    const match = msg.match(/t\.me\/([\w\d_]+)\/(\d+)/);

    if (!match) return;

    const jakartaHour = getJakartaHour();

    if (jakartaHour >= 0 && jakartaHour < 7) {
        await sendNotification(
            event,
            "Bot sedang offline (00:00 - 07:00 WIB)."
        );
        return;
    }

    if (botState.runningUsers[userId]) {
        console.log("Loop sudah berjalan untuk:", userId);
        return;
    }

    const currentToken = Date.now().toString();
    botState.runningUsers[userId] = currentToken;

    try {
        const channel = match[1];
        const messageId = parseInt(match[2]);

        botState.userStatus[userId] = {
            source: msg,
            channel,
            messageId,
            startedAt: new Date()
        };

        const channelEntity = await client.getEntity(channel);
        const notifiedErrors = new Set();

        while (botState.runningUsers[userId] === currentToken) {

            // Cek jam offline
            const hour = getJakartaHour();

            if (hour >= 0 && hour < 7) {
                delete botState.runningUsers[userId];

                await sendNotification(
                    event,
                    "Bot berhenti otomatis (00:00 - 07:00 WIB)."
                );
                break;
            }

            // Forward ke grup target
            for (const grp of botState.groups) {
                if (botState.runningUsers[userId] !== currentToken) break;

                try {
                    const groupEntity = await client.getEntity(grp);

                    if (botState.runningUsers[userId] !== currentToken) break;

                    await client.forwardMessages(groupEntity, {
                        messages: [messageId],
                        fromPeer: channelEntity
                    });

                    console.log("BERHASIL FORWARD KE:", grp);

                    notifiedErrors.delete(grp);

                } catch (err) {
                    console.log("GAGAL FORWARD KE:", grp, err.message);

                    if (!notifiedErrors.has(grp)) {
                        const message = forwardError(grp, err);

                        const sent = await sendNotification(event, message);

                        if (sent) {
                            notifiedErrors.add(grp);
                        }
                    }
                }

                if (botState.runningUsers[userId] !== currentToken) break;

                await sleep(25000);
            }

            // Delay sebelum mengulang auto-share
            for (let i = 0; i < botState.delayLoop / 60000; i++) {

                if (botState.runningUsers[userId] !== currentToken) break;

                await sleep(60000);

                if (botState.runningUsers[userId] !== currentToken) break;

                const hour = getJakartaHour();

                if (hour >= 0 && hour < 7) {
                    delete botState.runningUsers[userId];

                    await sendNotification(
                        event,
                        "Bot berhenti otomatis karena masuk jam offline."
                    );

                    break;
                }
            }
        }

    } catch (err) {
        console.log("ERROR USER:", userId, err);

        await sendNotification(
            event,
            `❗ Terjadi kesalahan sistem:\n${err.message}\n\nProses share dihentikan.`
        );

        if (botState.runningUsers[userId] === currentToken) {
            delete botState.runningUsers[userId];
        }
    }
}

module.exports = { autoShare };