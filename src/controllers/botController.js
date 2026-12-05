const { Telegraf, Markup } = require("telegraf");
const { eventAdapter } = require("./eventAdapter");
const { autoShare } = require("../service/autoShare");
const { botState } = require("../state/botState");
const { statusCommand } = require("../commands/status");
const { delayCommand } = require("../commands/delay");
const { stopCommand } = require("../commands/stop");
const {
    groupsCommand,
    groupCommand
} = require("../commands/group");

const bot = new Telegraf(process.env.BOT_TOKEN);

let waitingInput = null;

// Keamanan: hanya owner
bot.use((ctx, next) => {
    if (
        String(ctx.from?.id) !== process.env.OWNER_ID ||
        ctx.chat?.type !== "private"
    ) {
        return;
    }

    return next();
});

// Keyboard utama
const mainKeyboard = Markup.keyboard([
    ["▶️ Start Share", "🛑 Stop"],
    ["📊 Status", "⏱️ Delay"],
    ["👥 Groups"],
    ["➕ Add Group", "➖ Remove Group"],
    ["📝 Set Group", "🔄 Reset Group"],
    ["❌ Cancel"]
]).resize();

// Menampilkan menu
bot.start((ctx) => {
    waitingInput = null;

    return ctx.reply(
        "Selamat datang, hariini mau ngapain boss?",
        mainKeyboard
    );
});

// Start sebar
bot.hears("▶️ Start Share", async (ctx) => {
    const userId = String(ctx.from.id);

    if (botState.runningUsers[userId]) {
        return ctx.reply("⚠️ Auto share sedang berjalan.");
    }

    waitingInput = "share";

    await ctx.reply("Kirim link jualanan di telegram kamu ya:");
});

// Status
bot.hears("📊 Status", async (ctx) => {
    waitingInput = null;

    await statusCommand(
        eventAdapter(ctx),
        String(ctx.from.id)
    );
});

// Stop
bot.hears("🛑 Stop", async (ctx) => {
    waitingInput = null;

    await stopCommand(
        eventAdapter(ctx),
        String(ctx.from.id)
    );
});

// Delay
bot.hears("⏱️ Delay", async (ctx) => {
    waitingInput = "delay";

    await ctx.reply("Masukkan delay dalam menit:");
});

// Groups
bot.hears("👥 Groups", async (ctx) => {
    waitingInput = null;

    await groupsCommand(eventAdapter(ctx));
});

// Add Group
bot.hears("➕ Add Group", async (ctx) => {
    waitingInput = "add";

    await ctx.reply("Masukkan username grup:");
});

// Remove Group
bot.hears("➖ Remove Group", async (ctx) => {
    waitingInput = "remove";

    await ctx.reply("Masukkan username grup:");
});

// Set Group
bot.hears("📝 Set Group", async (ctx) => {
    waitingInput = "set";

    await ctx.reply(
        "Masukkan daftar grup.\nContoh: @grup1 @grup2"
    );
});

// Reset Group
bot.hears("🔄 Reset Group", async (ctx) => {
    waitingInput = null;

    await groupCommand(
        eventAdapter(ctx),
        "/group reset"
    );
});

// Cancel
bot.hears("❌ Cancel", async (ctx) => {
    waitingInput = null;

    await ctx.reply("Perintah dibatalkan.");
});

// Menangkap input setelah tombol ditekan
bot.on("text", async (ctx) => {
    if (!waitingInput) return;

    const input = ctx.message.text.trim();
    const userId = String(ctx.from.id);
    const event = eventAdapter(ctx);

    const action = waitingInput;
    waitingInput = null;

    if (action === "share") {
        if (!/^https:\/\/t\.me\/[\w]+\/\d+\/?$/.test(input)) {
            waitingInput = "share";
            return ctx.reply("❌ Link Telegram tidak valid!");
        }

        await ctx.reply("Link diterima, memeriksa auto share...");

        autoShare(event, input, userId).catch(console.error);

    } else if (action === "delay") {
        await delayCommand(
            event,
            `/delay ${input}`,
            userId
        );

    } else {
        await groupCommand(
            event,
            `/group ${action} ${input}`
        );
    }
});

module.exports = { bot };