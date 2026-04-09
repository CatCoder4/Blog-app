const mongoose = require("mongoose")

mongoose.connect(process.env.DATABASE_URL)


const userSchema = new mongoose.Schema({
    username: String,
    password: String,
    friends: Array,
    ProfilePicturePath: String,
    description: String,
    BanStatus: Boolean,
    WarningStatus: Boolean
})

module.exports = mongoose.model("User", userSchema)

