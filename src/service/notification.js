const { client } = require("../config/telegram");

async function sendNotification(event, message) {
    try {
        await event.message.reply({ message });
        return true;

    } catch (err) {
        console.log("Gagal mengirim notifikasi:", err.message);
        return false;
    }
}

async function sendPrivateNotification(userId, message) {
    try {
        await client.sendMessage(userId, { message });
        return true;

    } catch (err) {
        console.log("Gagal mengirim notifikasi:", err.message);
        return false;
    }
}

module.exports = {
    sendNotification,
    sendPrivateNotification
};