const express = require("express");

function startServer() {
    const app = express();

    app.get("/", (req, res) => {
        res.send("Bot is active!");
    });

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
        console.log(`Keep-alive server is running on port ${PORT}`);
    });
}

module.exports = { startServer };