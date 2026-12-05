// const { botState} = require("../state/botState")

// async function statusCommand(event, userId){
//     const status = botState.userStatus[userId];
//     const targetList = botState.groups.map(g => `• ${g}`).join("\n");
//         if (!botState.runningUsers[userId]) {
//             await event.message.reply({
//                 message: `Bot off
//                 ⏱  Delay: ${botState.delayLoop / 60000} menit
//                 🔗 Source: ${status?.source || "-"}
//                 👥 Target: ${targetList}
//                 👤 Running : ${Object.keys(botState.runningUsers).length} user`
//             })
//             return;
//         }
//             await event.message.reply({
//                 message: `Bot on
//                 ⏱  Delay: ${botState.delayLoop / 60000} menit
//                 🔗 Source: ${status?.source || "-"}
//                 👥 Target: ${targetList}
//                 👤 Running : ${Object.keys(botState.runningUsers).length} user`
//             });
// }
// module.exports = { statusCommand }
const { botState } = require("../state/botState");

function getStatus(userId) {
    const status = botState.userStatus[userId];
    const targetList = botState.groups.map(g => `• ${g}`).join("\n");

    return `${botState.runningUsers[userId] ? "Bot on" : "Bot off"}
⏱ Delay: ${botState.delayLoop / 60000} menit
🔗 Source: ${status?.source || "-"}
👥 Target: ${targetList}
👤 Running: ${Object.keys(botState.runningUsers).length} user`;
}

async function statusCommand(event, userId) {
    await event.message.reply({
        message: getStatus(userId)
    });
}

module.exports = { statusCommand, getStatus };