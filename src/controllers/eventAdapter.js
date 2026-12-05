function eventAdapter(ctx) {
    return {
        message: {
            reply: async (data) => {
                return ctx.reply(
                    typeof data === "string" ? data : data.message
                );
            }
        }
    };
}

module.exports = { eventAdapter };