const {
    createBatch,
    deleteBatch,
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
        const barang = args.slice(2).join(" ");

        if (!barang || !modal) {
            return sendNotification(
                event,
                "Format: FR Frost Dragon 1200k"
            );
        }

        const batch = await createBatch(barang, modal);

        return sendNotification(event,
            `✅ Batch berhasil dibuat!

Nomor: ${batch.id}
Barang: ${batch.barang}
Modal: Rp${rupiah(batch.modal)}`
        );
    }

    if (action === "delete") {
    const id = args[2];

    if (!id) {
        return sendNotification(
            event,
            "Masukkan Nomor batch!"
        );
    }

    if (!(await deleteBatch(id))) {
        return sendNotification(
            event,
            "❌ Batch tidak ditemukan!"
        );
    }

    return sendNotification(
        event,
        `✅ Batch ${id} berhasil dihapus!`
    );
}

    // Menambahkan penjualan
    if (action === "add") {
        const id = args[2];
        const price = parsePrice(args.pop());
        const barang = args.slice(3).join(" ");

        if (!id || !barang || !price) {
            return sendNotification(
                event,
                "Format: 1 FR Crow 650k"
            );
        }

        if (!await addSale(id, barang, price)) {
            return sendNotification(
                event,
                "❌ Batch tidak ditemukan atau sudah ditutup."
            );
        }

        return sendNotification(event,
            `✅ Penjualan berhasil dicatat!

Batch: ${id}
Barang: ${barang}
Harga: Rp${rupiah(price)}`
        );
    }

    // Menampilkan semua batch
    if (action === "list") {
        const batches = await getAllBatches();
    
        const list = batches.map(batch => {
            const totalSales = batch.sales.reduce(
                (total, sale) => total + sale.price, 0
            );
        
            return `${batch.id} - ${batch.barang}
    Modal: Rp${rupiah(batch.modal)}
    Pemasukan saat ini: Rp${rupiah(totalSales)}
    Status: ${batch.closed ? "Selesai ✅" : "Aktif ☑️"}`;
        }).join("\n\n➖➖➖➖➖➖➖➖➖➖➖➖➖\n\n");
    
        return sendNotification(event, list || "Belum ada batch.");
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
        `• ${sale.barang}: Rp${rupiah(sale.price)}`
    ).join("\n");

    return sendNotification(event,
        `📊 DETAIL PROFIT

➖➖➖➖➖➖➖➖➖➖➖➖➖➖➖

Nomor: ${batch.id}
Barang: ${batch.barang}
Modal: Rp${rupiah(batch.modal)}

🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩

Hasil Penjualan:
${sales || "Belum ada penjualan"}

🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩🟩

Untung Total: Rp${rupiah(batch.totalSales)}
Selisih terhadap modal: Rp. ${rupiah(batch.profit)}
Status: ${batch.closed ? "Selesai ✅" : "Aktif ☑️"}`
    );
}

module.exports = { profitCommand };