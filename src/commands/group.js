const { botState, DEFAULT_GROUPS } = require("../state/botState");

// Command /groups
async function groupsCommand(event) {
    const groupList = botState.groups.length > 0
        ? botState.groups.map(g => `• @${g}`).join("\n")
        : "Tidak ada grup target.";

    await event.message.reply({
        message: `Daftar Grup Target Saat Ini:\n${groupList}`
    });
}

// Command /group
async function groupCommand(event, msg) {
    const args = msg.split(" ");
    const command = args[1];

    if (command === "add" && args[2]) {
        const newGroup = args[2].replace("@", "");

        if (!botState.groups.includes(newGroup)) {
            botState.groups.push(newGroup);

            await event.message.reply({
                message: `✅ Grup @${newGroup} berhasil ditambahkan.`
            });
        } else {
            await event.message.reply({
                message: `⚠️ Grup @${newGroup} sudah ada di daftar.`
            });
        }

    } else if (command === "remove" && args[2]) {
        const targetGroup = args[2].replace("@", "");
        const index = botState.groups.indexOf(targetGroup);

        if (index !== -1) {
            botState.groups.splice(index, 1);

            await event.message.reply({
                message: `✅ Grup @${targetGroup} berhasil dihapus.`
            });
        } else {
            await event.message.reply({
                message: `⚠️ Grup @${targetGroup} tidak ditemukan.`
            });
        }

    } else if (command === "set" && args.length > 2) {
        botState.groups = args.slice(2).map(g => g.replace("@", ""));

        await event.message.reply({
            message: `✅ Daftar grup berhasil diperbarui:\n${botState.groups.map(g => `• @${g}`).join("\n")}`
        });

    } else if (command === "reset") {
        botState.groups = [...DEFAULT_GROUPS];

        await event.message.reply({
            message: `✅ Daftar grup dikembalikan ke default:\n${botState.groups.map(g => `• @${g}`).join("\n")}`
        });

    } else {
        await event.message.reply({
            message: "❌ Perintah tidak valid.\n\nGunakan:\n- /group add @nama\n- /group remove @nama\n- /group set @grup1 @grup2\n- /group reset"
        });
    }
}

module.exports = { groupsCommand, groupCommand };