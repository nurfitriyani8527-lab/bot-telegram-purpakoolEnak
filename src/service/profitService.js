const { database } = require("../config/database");

const profits = database.collection("profits");
const counters = database.collection("counters");

async function getBatch(id) {
    return await profits.findOne({ id });
}

async function createBatch(pet, modal) {
    const counter = await counters.findOneAndUpdate(
        { _id: "profit" },
        { $inc: { seq: 1 } },
        {
            upsert: true,
            returnDocument: "after"
        }
    );

    const id = String(counter.seq).padStart(3, "0");

    const batch = {
        id,
        pet,
        modal,
        sales: [],
        closed: false,
        createdAt: new Date()
    };

    await profits.insertOne(batch);

    return batch;
}

async function addSale(id, pet, price) {
    const result = await profits.updateOne(
        { id, closed: false },
        {
            $push: {
                sales: {
                    pet,
                    price,
                    soldAt: new Date()
                }
            }
        }
    );

    return result.modifiedCount > 0;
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
    createBatch,
    addSale,
    getAllBatches,
    getProfit,
    closeBatch
};