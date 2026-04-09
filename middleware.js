const jwt = require("jsonwebtoken")

const Forbidden = 403
const unauthorized = 401
const ServerError = 500

const resourceURL = "http://192.168.100.111"

// authenticate a token to get a user
function authenticateToken(req, res, next) {
    req.tokenExpired = false
    const authHeader = req.headers["authorization"]
    const token = authHeader && authHeader.split(' ')[1]
    if (token == null) return res.sendStatus(unauthorized)

    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, async (err, user) => {
        if (err) {
            if (err.name === "TokenExpiredError") {
                req.tokenExpired = true
            }
            else {
                return res.sendStatus(Forbidden)
            }
        } 
        if (req.tokenExpired) return next()
        req.user = user
        return next()
    })
}

// if the access token is expired checks refresh token and generates a new access token, otherwise continue
async function CheckRefreshToken(req, res, next) {
    if (!req.tokenExpired) return next()
    let Token = req.cookies.refreshToken
    const response = await fetch(resourceURL +":5500/token", {
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({token: Token}),
        method: "POST"
    })
    if (response.status == unauthorized) {
        return res.sendStatus(unauthorized)
    }

    if (response.status == Forbidden) {
        return res.sendStatus(Forbidden)
    }
    accessTokenJson = await response.json()
    accessToken = accessTokenJson.accessToken
    jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET, (err, user) => {
        if (err) {
            res.sendStatus(Forbidden)
        }
        req.user = user
        return next()
    })
}

module.exports = {authenticateToken, CheckRefreshToken}