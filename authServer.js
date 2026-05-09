require("dotenv").config()

const express = require("express")
const bcrypt = require("bcrypt")
const mongoose = require("mongoose")
const jwt = require("jsonwebtoken")
const cors = require("cors")
const cookieParser = require("cookie-parser")


const authenticateToken = require("./middleware").authenticateToken
const CheckRefreshToken = require("./middleware").CheckRefreshToken

const app = express()
mongoose.connect(process.env.DATABASE_URL)
const User = require("./MongodbSchemas/user")
const TokenDB = require("./MongodbSchemas/tokens")
const Posts = require("./MongodbSchemas/posts")

// constants

const corsOptions = {
  origin: "http://192.168.100.111:3000",
  optionsSuccessStatus: 200
}

// app uses

const port = 5500
const resourceURL = "http://192.168.100.111"

app.use(cors(corsOptions))
app.use(express.json())
app.use(express.urlencoded())
app.use(cookieParser())

let refreshTokens = []

/*let tokenArray = TokenDB.find()
for (let i = 0; i < tokens.length; i++) {
    console.log(tokenArray)
    refreshTokens.push(tokenArray[i].token)
}*/




app.delete('/logout', async(req, res) => {
    refreshTokens = refreshTokens.filter(token => token != req.body.token)
    await TokenDB.deleteOne({token: req.body.token})
    res.sendStatus(204)
})

app.post("/token", async (req, res) => {
    let tokenArray = await TokenDB.find()
    for (let i = 0; i < tokenArray.length; i++) {
        refreshTokens.push(tokenArray[i].token)
    }

    const refreshToken = req.body.token
    if (refreshToken == null) { return res.sendStatus(401) }
    if (!refreshTokens.includes(refreshToken)) { return res.sendStatus(403) }

    jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET, (err, user) => {
        if (err) {
            res.sendStatus(403)
        }

        const accessToken = generateAccessToken({ username: user.username, authorization: user.authorization})
        res.json( { accessToken: accessToken } )
    })
})

app.delete("/deleteAccount", authenticateToken, CheckRefreshToken, async(req, res) => {
    if (req.user.username != req.body.username) {
        return res.sendStatus(403)
    }

    console.log(req.user.username)
    await User.deleteOne({username: req.user.username})
    await TokenDB.deleteOne({token: req.user.token})
    await Posts.deleteMany({username: req.user.username})
    await User.updateMany({friends: [req.user.username]}, {'$pull': {friends: req.user.username}})
    res.sendStatus(204)
})

app.delete("/IssueBan", authenticateToken, CheckRefreshToken, async(req, res) => {
    console.log(req.user)
    if (req.user.authorization != 1) {
        return res.sendStatus(403)
    }

    await User.updateOne({username: req.body.username}, {BanStatus: true})
    res.sendStatus(204)
})

app.delete("/IssueWarning", authenticateToken, CheckRefreshToken, async(req, res) => {
    if (req.user.authorization != 1) {
        return res.sendStatus(403)
    }

    await User.updateOne({username: req.body.username}, {WarningStatus: true})
    res.sendStatus(204)
})

app.put("/CheckUserBanStatus", async (req, res) => {
    const data = await User.findOne({username: req.body.username}, {BanStatus: true, WarningStatus: true})
    const BanStatus = data.BanStatus
    const WarnStatus = data.WarningStatus

    if (BanStatus) {
        const authHeader = req.headers["authorization"]
        const token = authHeader && authHeader.split(' ')[1]
        
        await fetch(resourceURL + ":5500/deleteAccount", {
            method: "DELETE",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({username: req.body.username})
        })

        res.sendStatus(204)
    }
    else if(WarnStatus) {
        await User.updateOne({username: req.body.username}, {WarningStatus: false})
        res.sendStatus(201)
    }
    else {
        res.sendStatus(200)
    }
})


app.post('/users', async (req, res) => {
    if ( await User.exists({username: req.body.username}) ) {
        return res.sendStatus(409)//.send("User already exists")
    }
    try {
        const HashedPassword  = await bcrypt.hash(req.body.password, 10)
        await User.create({ 
            username: req.body.username, 
            password: HashedPassword,
            friends: [],
            ProfilePicturePath: "",
            BanStatus: false,
            WarningStatus: false,
            DisplayName: "", 
            Private: false})
        
        const response = await fetch(resourceURL + ":5500/users/login", {
            headers: {
                "Content-Type": "application/json"
            },
            method: "POST",
            body: JSON.stringify({ username: req.body.username, password: req.body.password })
        })

        let result = await response.json()
        res.json(result)
    } catch (error) {
        res.status(500).send("Something went wrong creating the user")   
    }

})

app.get("/users", async(req, res) => {
    res.send(await User.find({}, {username: true, friends: true}))
})

const authenticate = async(req, res, next) => {
    const username = req.body.username
    if (username == process.env.ADMINASTRATOR_USER) {
        try {
            if (await bcrypt.compare(req.body.password, process.env.ADMINASTRATOR_PASS)) {
                req.body.isAdmin = 1
                return next()
            }
            else {
                res.status(400)
            }
        } catch (e) {
            res.status(500).send("Something went wrong accessing admin portal")
        }
    }
    const user = await User.findOne({ username: username })

    if (user == null) {
        return res.status(400).send("cannot find user")
    }
    try {
        if (!await bcrypt.compare(req.body.password, user.password)) {
            return res.send("Not allowed")
        }
        req.body.isAdmin = 0
        return next()
    } catch (error) {
        res.status(500).send("something went wrong authenticating")
    }
}   


app.post('/users/login', authenticate, async(req, res) => {
    const username = req.body.username
    const user = {
        username: username,
        authorization: req.body.isAdmin
    }

    let amountOfDaysTilExpire = 2
    const accessToken = generateAccessToken(user)
    const refreshToken = jwt.sign(user, process.env.REFRESH_TOKEN_SECRET)
    let expireDate = new Date()
    if (user.authorization == 1) {
        amountOfDaysTilExpire = 1      
    }
    expireDate.setDate(expireDate.getDate() + amountOfDaysTilExpire)
    await TokenDB.create({ token: refreshToken, expireAt: expireDate})
    res.json({ accessToken: accessToken, refreshToken: refreshToken })
})

app.post("/FriendOfUser", async(req, res) => {
    res.send(await User.find({username: req.body.username}, {friends: true}))
})

function generateAccessToken(user) {
    return jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '5m'})
}


app.listen(port, console.log("App running on http://localhost:5500"))