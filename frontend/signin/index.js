const info = document.getElementById("info")
const form = document.querySelector("form")
const username = document.getElementById("username")
const password = document.getElementById("password")

const resourceURL = "http://192.168.100.111"

window.onload = () => {
    if (document.cookie.includes("refreshToken") === true) {
        location.replace(resourceURL + ":3000")
    }
    info.style.visibility = "hidden"
}

form.addEventListener("submit", async (e) => {
    e.preventDefault()

    const response = await fetch(resourceURL + ":5500/users", {
        method: "POST",
        body: JSON.stringify({username: username.value, password: password.value}),
        headers: {
            "Content-Type": "application/json"
        }
    })
    if (response.status == 409) {
        info.style.visibility = "visible"
        return
    }

    let result = await response.json()
    localStorage.setItem("WebsiteAccessToken", JSON.stringify(result.accessToken))
    if (!document.cookie.includes("Settings=")) {
        document.cookie = "Settings=" + JSON.stringify({}) + ";path=/"
    }
    setRefreshCookie(2, JSON.stringify(result.refreshToken))
    location.replace(resourceURL + ":3000")
})

function setRefreshCookie(daysUntilExp, refToken) {
    const d = new Date()
    d.setTime(d.getTime() + (daysUntilExp*24*60*60*1000))
    let expires = "expires=" + d.toUTCString()
    document.cookie = `refreshToken=${refToken};` + expires + ";path=/"
}