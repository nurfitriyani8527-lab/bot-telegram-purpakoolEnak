const { botState } = require("../state/botState");

async function delayCommand(event, msg, userId) {
    if (userId !== process.env.OWNER_ID) {
        console.log("Bukan owner");
        return;
    }

    const menit = parseInt(msg.split(" ")[1]);

    if (isNaN(menit) || menit <= 0) {
        await event.message.reply({
            message: "❌ Masukkan delay yang valid!"
        });
        return;
    }

    botState.delayLoop = menit * 60000;

    await event.message.reply({
        message: `Delay diubah menjadi ${menit} menit`
    });
}

module.exports = { delayCommand };