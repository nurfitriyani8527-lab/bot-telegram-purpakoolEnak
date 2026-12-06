const {
    createBatch,
    addSale,
    getAllBatches,
    getProfit,
    closeBatch
} = require("../service/profitService");
const { parsePrice } = require("../utils/parsePrice");
const { sendNotification } = require("../service/notification");

const rupiah = value => value.toLocaleString("id-ID");

async function profitCommand(event, msg) {
    const args = msg.trim().split(/\s+/);
    const action = args[1];

    // Membuat batch
    if (action === "new") {
        const modal = parsePrice(args.pop());
        const pet = args.slice(2).join(" ");

        if (!pet || !modal) {
            return sendNotification(
                event,
                "Format: FR Frost Dragon 1200k"
            );
        }

        const batch = await createBatch(pet, modal);

        return sendNotification(event,
            `✅ Batch berhasil dibuat!

ID: ${batch.id}
Pet: ${batch.pet}
Modal: Rp${rupiah(batch.modal)}`
        );
    }

    // Menambahkan penjualan
    if (action === "add") {
        const id = args[2];
        const price = parsePrice(args.pop());
        const pet = args.slice(3).join(" ");

        if (!id || !pet || !price) {
            return sendNotification(
                event,
                "Format: 001 FR Crow 650k"
            );
        }

        if (!await addSale(id, pet, price)) {
            return sendNotification(
                event,
                "❌ Batch tidak ditemukan atau sudah ditutup."
            );
        }

        return sendNotification(event,
            `✅ Penjualan berhasil dicatat!

Batch: ${id}
Pet: ${pet}
Harga: Rp${rupiah(price)}`
        );
    }

    // Menampilkan semua batch
    if (action === "list") {
        const batches = await getAllBatches();     
        const list = batches.map(batch =>
            `${batch.id} - ${batch.pet}
Modal: Rp${rupiah(batch.modal)}
Status: ${batch.closed ? "Selesai" : "Aktif"}`
        ).join("\n\n");

        return sendNotification(
            event,
            list || "Belum ada batch."
        );
    }

    // Menutup batch
    if (action === "close") {
        const id = args[2];

        if (!await closeBatch(id)) {
            return sendNotification(
                event,
                "❌ Batch tidak ditemukan atau sudah ditutup."
            );
        }

        return sendNotification(
            event,
            `🔒 Batch ${id} berhasil ditutup!`
        );
    }

    // Menampilkan detail profit
    const batch = await getProfit(action);

    if (!batch) {
        return sendNotification(
            event,
            "❌ Batch tidak ditemukan."
        );
    }

    const sales = batch.sales.map(sale =>
        `• ${sale.pet}: Rp${rupiah(sale.price)}`
    ).join("\n");

    return sendNotification(event,
        `📊 DETAIL PROFIT

ID: ${batch.id}
Pet: ${batch.pet}
Modal: Rp${rupiah(batch.modal)}

Hasil Penjualan:
${sales || "Belum ada penjualan"}

Total: Rp${rupiah(batch.totalSales)}
Selisih terhadap modal: Rp${rupiah(batch.profit)}
ROI: ${batch.roi.toFixed(2)}%
Status: ${batch.closed ? "Selesai" : "Aktif"}`
    );
}

module.exports = { profitCommand };