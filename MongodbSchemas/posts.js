const mongoose = require("mongoose")

mongoose.connect(process.env.DATABASE_URL)


const PostSchema = new mongoose.Schema({
    username: String,
    content: String,
    title: String
})

module.exports = mongoose.model("Post", PostSchema)

