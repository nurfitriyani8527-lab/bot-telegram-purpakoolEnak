const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;
const mongoClient = new MongoClient(uri);

const database = mongoClient.db("userBot");

async function koneksi() {
    await mongoClient.connect();
    console.log("Berhasil terhubung ke MongoDB Atlas!");
}

module.exports = { koneksi, database };