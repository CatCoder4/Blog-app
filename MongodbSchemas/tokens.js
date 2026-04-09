const mongoose = require("mongoose")

mongoose.connect(process.env.DATABASE_URL)


const TokenSchema = new mongoose.Schema({
    token: String,
    expireAt: Date
})

module.exports = mongoose.model("token", TokenSchema)

