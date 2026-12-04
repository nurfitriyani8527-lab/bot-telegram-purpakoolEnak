function forwardError(grp, error) {
    const errMsg = error.message || "";

    let message = `⚠️ Gagal forward ke grup @${grp}.\n`;

    if (
        errMsg.includes("CHAT_WRITE_FORBIDDEN") ||
        errMsg.includes("write in this chat")
    ) {
        message += "❌ Akun tidak memiliki akses mengirim pesan.";

    } else if (errMsg.includes("CHAT_GUEST_SEND_FORBIDDEN")) {
        message += "🔒 Akun harus bergabung ke grup terlebih dahulu.";

    } else if (
        errMsg.includes("Could not find the input entity") ||
        errMsg.includes("USERNAME_NOT_OCCUPIED") ||
        errMsg.includes("Nobody is using this username") ||
        errMsg.includes("USERNAME_INVALID")
    ) {
        message += "🔍 Grup tidak ditemukan atau username tidak valid.";

    } else if (
        errMsg.includes("CHANNEL_PRIVATE") ||
        errMsg.includes("ChannelPrivateError") ||
        errMsg.includes("banned from")
    ) {
        message += "🚫 Grup privat atau akun telah diban.";

    } else if (errMsg.includes("SLOWMODE_WAIT")) {
        message += "⏳ Grup mengaktifkan slow mode.";

    } else {
        message += `❗️ Error: ${errMsg}`;
    }

    return message;
}

module.exports = { forwardError };