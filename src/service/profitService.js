const { database } = require("../config/database");

const profits = database.collection("profits");
const counters = database.collection("counters");

async function getBatch(id) {
    return await profits.findOne({ id });
}

async function createBatch(barang, modal) {
    const counter = await counters.findOneAndUpdate(
        { _id: "profit" },
        { $inc: { seq: 1 } },
        {
            upsert: true,
            returnDocument: "after"
        }
    );

    const id = String(counter.seq);

    const batch = {
        id,
        barang,
        modal,
        sales: [],
        closed: false,
        createdAt: new Date()
    };

    await profits.insertOne(batch);

    return batch;
}

async function addSale(id, barang, price) {
    const result = await profits.updateOne(
        { id, closed: false },
        {
            $push: {
                sales: {
                    barang,
                    price,
                    soldAt: new Date()
                }
            }
        }
    );

    return result.modifiedCount > 0;
}

async function deleteBatch(id) {
    const result = await profits.deleteOne({ id });

    return result.deletedCount > 0;
}

async function getAllBatches() {
    return await profits.find().toArray();
}

async function getProfit(id) {
    const batch = await getBatch(id);

    if (!batch) return null;

    const totalSales = batch.sales.reduce(
        (total, sale) => total + sale.price, 0
    );

    const profit = totalSales - batch.modal;
    const roi = (profit / batch.modal) * 100;

    return {
        ...batch,
        totalSales,
        profit,
        roi
    };
}

async function closeBatch(id) {
    const result = await profits.updateOne(
        { id, closed: false },
        {
            $set: {
                closed: true,
                closedAt: new Date()
            }
        }
    );

    return result.modifiedCount > 0;
}

module.exports = {
    getBatch,
    deleteBatch,
    createBatch,
    addSale,
    getAllBatches,
    getProfit,
    closeBatch
};