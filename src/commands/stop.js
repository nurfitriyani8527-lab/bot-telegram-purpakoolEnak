const { botState } = require("../state/botState");

async function stopCommand(event, userId) {
    console.log("STOP DARI:", userId);

    delete botState.runningUsers[userId];

    console.log("RUNNING USERS:", botState.runningUsers);

    await event.message.reply({
        message: "Bot berhenti, makasih boss"
    });
}

module.exports = { stopCommand };