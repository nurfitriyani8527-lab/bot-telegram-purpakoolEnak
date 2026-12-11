const {
    wtbCollection,
    startWtbSearch,
    stopWtbSearch,
    activeSearches
} = require("../service/wtbService");

function parseBudget(value) {
    const text = String(value || "")
        .toLowerCase()
        .replace(",", ".")
        .trim();

    const match = text.match(/^(\d+(?:\.\d+)?)\s*(k|rb|ribu|m|jt|juta)?$/);

    if (!match) return null;

    const number = Number(match[1]);
    const unit = match[2] || "";

    if (["m", "jt", "juta"].includes(unit)) return number * 1000;
    if (["k", "rb", "ribu"].includes(unit)) return number;

    return number >= 1000 ? number / 1000 : number;
}

function formatBudget(value) {
    if (value >= 1000) return `${value / 1000}m`;
    return `${value}k`;
}

async function nextWtbId() {
    const last = await wtbCollection
        .find({})
        .sort({ createdAt: -1 })
        .limit(1)
        .toArray();

    if (!last.length) return "1";

    const lastNumber = Number(last[0].id);
    return String(lastNumber + 1);
}

async function wtbCommand(event, msg, userId) {
    const args = String(msg || "").trim().split(/\s+/);
    const reply = async text => {
        await event.message.reply({ message: text });
    };

    // /wtb list
    if (args[1] === "list") {
        const searches = await wtbCollection
            .find({})
            .sort({ createdAt: -1 })
            .limit(20)
            .toArray();

        if (!searches.length) {
            return reply("Belum ada pencarian WTB.");
        }

        const text = searches.map(item => {
            const status = item.status === "searching"
                ? "🔎 Mencari"
                : item.status === "found"
                    ? "✅ Ditemukan"
                    : "⛔ Dihentikan";

            return (
                `#${item.id} — ${item.pet}\n` +
                `Budget: ${item.budgetLabel}\n` +
                `Status: ${status}`
            );
        }).join("\n\n");

        return reply(`📋 DAFTAR WTB\n\n${text}`);
    }

    // /wtb stop
    // /wtb stop 1
    if (args[1] === "stop") {
        const id = args[2];

        if (id) {
            const search = await wtbCollection.findOne({ id });

            if (!search || search.status !== "searching") {
                return reply(`WTB #${id} tidak ditemukan atau sudah berhenti.`);
            }

            stopWtbSearch(id);

            await wtbCollection.updateOne(
                { id },
                { $set: { status: "stopped", stoppedAt: new Date() } }
            );

            return reply(`⛔ Pencarian WTB #${id} berhasil dihentikan.`);
        }

        const runningIds = [...activeSearches.keys()];

        stopWtbSearch();

        await wtbCollection.updateMany(
            { status: "searching" },
            { $set: { status: "stopped", stoppedAt: new Date() } }
        );

        return reply(
            `⛔ Semua pencarian WTB dihentikan.\n` +
            `Jumlah pencarian aktif: ${runningIds.length}`
        );
    }

    // /wtb 1
    if (args[1] && /^\d+$/.test(args[1])) {
        const search = await wtbCollection.findOne({ id: args[1] });

        if (!search) return reply(`WTB #${args[1]} tidak ditemukan.`);

        return reply(
            `📦 DETAIL WTB #${search.id}\n\n` +
            `Pet: ${search.pet}\n` +
            `Budget: ${search.budgetLabel}\n` +
            `Status: ${search.status}\n` +
            `Dibuat: ${search.createdAt.toLocaleString("id-ID")}\n` +
            (search.result
                ? `\nGrup: ${search.result.group}\nHarga: ${search.result.price}k\nPostingan:\n${search.result.text}`
                : "")
        );
    }

    // /wtb fr frost dragon 1200k
    const budgetLabel = args[args.length - 1];
    const budget = parseBudget(budgetLabel);

    if (args.length < 3 || budget === null || budget <= 0) {
        return reply(
            "Format WTB tidak valid.\n\n" +
            "Contoh:\n" +
            "/wtb fr frost dragon 1200k\n\n" +
            "Command:\n" +
            "/wtb list\n" +
            "/wtb 1\n" +
            "/wtb stop 1\n" +
            "/wtb stop"
        );
    }

    const pet = args.slice(1, -1).join(" ").trim();

    const id = await nextWtbId();

    const search = {
        id,
        userId: String(userId),
        pet,
        budget,
        budgetLabel,
        status: "searching",
        createdAt: new Date()
    };

    await wtbCollection.insertOne(search);

    try {
        await startWtbSearch(search);
    } catch (error) {
        await wtbCollection.updateOne(
            { id },
            { $set: { status: "stopped", error: error.message } }
        );

        return reply(`WTB #${id} gagal dimulai: ${error.message}`);
    }

    return reply(
        `🔎 WTB #${id} berhasil dibuat!\n\n` +
        `Pet: ${pet}\n` +
        `Budget maksimal: ${budgetLabel}\n\n` +
        `coba diperhatiin sekali lagi apakah ada typo validasinya lumayan ketat nih bos 🙏\n\n` +
        `Sedang memeriksa riwayat pesan 7 hari terakhir dan memantau postingan baru.\n` +
        `Pencarian berhenti otomatis saat menemukan satu postingan yang cocok.\n\n` +
        `okeh ditunggu ya!`
    );
}

module.exports = { wtbCommand };
