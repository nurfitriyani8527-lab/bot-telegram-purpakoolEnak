require('dotenv').config();
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

async function koneksi() {
  try {
    await client.connect();
    console.log("Berhasil terhubung ke MongoDB Atlas!");

    // Pilih nama database dan collection
    const database = client.db('userBot');
    const collection = database.collection('wts');

  } catch (error) {
    console.error("Gagal terhubung:", error);
  } finally {
    await client.close();
  }
}

module.exports = koneksi

