const DEFAULT_GROUPS = [
    "adoptmeindooooo",
    "adoptmeindosuper"
];

const botState = {
    groups: [...DEFAULT_GROUPS],
    targetGroups: [],
    runningUsers: {},
    userStatus: {},
    delayLoop: 480000
};

module.exports = { botState, DEFAULT_GROUPS };