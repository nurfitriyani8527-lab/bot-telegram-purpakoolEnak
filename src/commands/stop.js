const { botState } = require("../state/botState");

function stopCommand(userId) {
    console.log("STOP DARI:", userId);

    delete botState.runningUsers[userId];

    console.log("RUNNING USERS:", botState.runningUsers);
}

module.exports = { stopCommand };