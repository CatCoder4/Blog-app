// package imports
require("dotenv").config()
const express = require("express")
const jwt = require("jsonwebtoken")
const cookieParser = require("cookie-parser")
const fs = require('fs')
const mongoose = require("mongoose")
const app = express()
const cors = require("cors")
const multer = require("multer")
const bcrypt = require("bcrypt")

// middleware
const authenticateToken = require("./middleware").authenticateToken
const CheckRefreshToken = require("./middleware").CheckRefreshToken

// database setup
mongoose.connect(process.env.DATABASE_URL)
const Posts = require("./MongodbSchemas/posts")
const users = require("./MongodbSchemas/user")


// App uses

const storage = multer.memoryStorage()
const Upload = multer({storage: storage})

const corsOptions = {
    origin: "http://192.168.100.111:3000",
    optionsSuccessStatus: 200
}

app.use(cors(corsOptions))
app.use(express.static("frontend"))
app.use(express.urlencoded())
app.use(express.raw())
app.use(cookieParser())
app.use(express.json())

// Http response codes
const serverError = 500
const unauthorized = 401
const Forbidden = 403
const NotFound = 404

// constants


const port = 3000
const resourceURL = "http://192.168.100.111"

// get urls 

// main page
app.get('/', (req, res) => {
    fs.readFile("frontend/main/index.html", 'utf8', (err, html) => {
        if (err) {
            res.send(err)
        }

        res.send(html)
    })
})

// login page
app.get('/login', (req, res) => {
    fs.readFile("frontend/login/index.html", 'utf8', (err, html) => {
        if (err) {
            res.send(err)
        }

        res.send(html)
    })
})

// sign up page
app.get("/sign%20up", (req, res) => {
    fs.readFile("frontend/signin/index.html", 'utf8', (err, html) => {
        if (err) {
            res.send(err)
        }

        res.send(html)
    })
})

// find friends page
app.get("/friends", (req, res) => [
    fs.readFile("frontend/friends/index.html", 'utf8', (err, html) => {
        if (err) {
            res.send(err)
        }

        res.send(html)
    })
])

// Settings page
app.get("/settings", (req, res) => {
    fs.readFile("frontend/settingsPage/index.html", 'utf8', (err, html) => {
        if (err) {
            res.send(err)
        }

        res.send(html)
    }) 
})


// profile page
app.get("/profile/:username", (req, res) => {
    fs.readFile("frontend/profile/index.html", 'utf8', (err, html) => {
        if (err) {
            res.send(err)
        }

        res.send(html)
    })
})

// get displayName of user
app.put("/DisplayName", async (req, res) => {
    const displayName = users.findOne({username: req.body.username}, {DisplayName})[0]
    res.send(displayName)
})


app.patch("/SearchUser", async (req, res) =>{
    const result = await users.find({"$or": [{username: req.body.Username}, {username: req.body.Username.toLowerCase()}]}, {username: true, friends: true})
    res.send(result)
})


// get all posts from the user based on authorizarion
app.get("/posts", authenticateToken, CheckRefreshToken, async (req, res) => {
    //res.json({posts: posts.filter(post => post.username == req.user.username), username: req.user.username})
    const user = await users.findOne({username: req.user.username})
    const posts = await Posts.find({username: user.username})
    for (let i = 0; i < user.friends.length; i++) {
        const friendPosts = await Posts.find({username: user.friends[i]})
        friendPosts.forEach(post => {
            posts.push(post)
        })
    }

    if(req.user.authorization == 1) {
        return res.json({username: req.user.username, admin: true})
    }
    return res.json({posts: posts, username: req.user.username, friends: user.friends, user: req.user})
})



// User related routes

app.post("/makePost", authenticateToken, CheckRefreshToken, (req, res) => {
    if(req.user.username != req.body.Username) {
        return res.sendStatus(Forbidden)
    }
    try {
        Posts.insertOne({ title: req.body.Title, content: req.body.Content, username: req.body.Username})
        return res.sendStatus(201)
    }
    catch(e) {
        return res.sendStatus(serverError).send(e)
    }

})

// ${req.body.file.name.split(".")[1]}

app.post("/UploadImage", authenticateToken, CheckRefreshToken, Upload.single("file"), async (req, res) => {
    const filename = req.file.originalname
    fs.stat("./frontend/ProfilePictures/" + filename, (err, stat) => {
        if (err == null) {
            fs.unlink("./ProfilePictures/" + filename, (err) => {
                if (err) return res.sendStatus(serverError)
            })
        }
    })

    try {
        const NewFileName = req.user.username + "." + filename.split(".")[filename.split(".").length -1]
        const FilePath = `./frontend/ProfilePictures/${NewFileName}`
        await users.updateOne({username: req.user.username}, {ProfilePicturePath: "../ProfilePictures/" + NewFileName})
        fs.writeFile(FilePath, req.file.buffer, () => {
            res.sendStatus(200)
        })
    } catch (e) {
        res.sendStatus(serverError)
    }
})

app.put("/AddFriend", authenticateToken, CheckRefreshToken, async (req, res) => {
    if(req.user.username != req.body.username) {
        return res.sendStatus(403)
    }
    await users.updateOne({username: req.body.username}, {'$push': {"friends": req.body.newFriend}})
    return res.sendStatus(201)
})

app.put("/RemoveFriend", authenticateToken, CheckRefreshToken, async (req, res) => {
    if(req.user.username != req.body.username) {
        return res.sendStatus(403)
    }
    await users.updateOne({username: req.body.username}, {'$pull': {friends: req.body.Friend}})
    return res.sendStatus(201)
})

app.put("/SaveDescription", authenticateToken, CheckRefreshToken, async (req, res) => {
    if(req.user.username != req.body.username) {
        return res.sendStatus(403)
    }
    console.log(req.body.username, req.body.NewDescription)
    await users.updateOne({username: req.body.username}, {description: req.body.NewDescription})
    return res.sendStatus(201)
})

app.put("/ChangeDisplayName", authenticateToken, CheckRefreshToken, async (req, res) => {
    await users.updateOne({username: req.user.username}, {"$set": {DisplayName: req.body.NewDisplayName}})

    return res.sendStatus(200)
})

app.put("/ChangePassword", authenticateToken, CheckRefreshToken, async (req, res) => {
    const UserInformation = await users.findOne({username: req.user.username}, {password: true})
    if (await bcrypt.compare(req.body.OldPassword, UserInformation.password) === false) {
        return res.sendStatus(403)
    }

    await users.updateOne({username: req.user.username}, {"$set": {password: await bcrypt.hash(req.body.NewPassword, 10)}})

    return res.sendStatus(200)
})

app.put("/TogglePrivate", authenticateToken, CheckRefreshToken, async (req, res) => {

})

app.post("/AuthorizeAndReturn", authenticateToken, CheckRefreshToken, async (req, res) => {
    const friends = (await users.findOne({username: req.user.username}, {friends: true})).friends
    const data = (await users.findOne({username: req.body.ProfileUsername}, {description: true, ProfilePicturePath: true, DisplayName: true}))

    return res.json({username: req.user.username, admin: req.user.authorization, friends: friends, description: data.description, profilePicturePath: data.ProfilePicturePath,
        DisplayName: data.DisplayName
    })
})

app.delete("/deletePost", authenticateToken, CheckRefreshToken, async (req, res) => {
    if(req.user.username != req.body.Username) {
        return res.sendStatus(Forbidden)
    }
    try {
        if(await Posts.exists({title: req.body.title, username: req.body.username, content: req.body.content})) {
            await Posts.deleteOne({title: req.body.title, username: req.body.username, content: req.body.content})
            return res.sendStatus(200)
        }
        else {
            return res.sendStatus(NotFound)
        }
    } catch (e) {
        return res.sendStatus(serverError).send(e)
    }
})




app.listen(port, console.log("App running on http://192.168.100.111:3000"))