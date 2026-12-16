
const { botState } = require("../state/botState");

function getStatus(userId) {
    const status = botState.userStatus[userId];

    const targetList = botState.targetGroups.length > 0
        ? botState.targetGroups.map(g => `• ${g.title}`).join("\n")
        : "Belum ada grup target.";

    return `${botState.runningUsers[userId] ? "Bot on" : "Bot off"}
    ⏱ Delay: ${botState.delayLoop / 60000} menit
    🔗 Source: ${status?.source || "-"}
    👥 Target:
    ${targetList}
    👤 Running: ${Object.keys(botState.runningUsers).length} user`;
}

async function statusCommand(event, userId) {
    await event.message.reply({
        message: getStatus(userId)
    });
}

module.exports = { statusCommand, getStatus };
