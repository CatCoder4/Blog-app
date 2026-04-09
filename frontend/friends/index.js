const UsersContainer = document.getElementsByClassName("MainContainer")[0]
let username;
const usernames = []
const resourceURL = "http://192.168.100.111"

window.onload = async function() {
    if (document.cookie == "") {
        location.replace(resourceURL + ":3000")
    }

    const user = await authorizeUser()
    username = user.username

    const response = await fetch(resourceURL + ":5500/users")
    if(!response.ok) {
        //location.reload()
    }

    const result = await response.json()
    
    let index = 0
    for (let i = 0; i < result.length; i++) {
        if (makeUserContainer(result[i].username, index, user.friends) == null) {
            continue
        } else {
            index++
        }
    }
}

async function authorizeUser() {
    const response = await fetch(resourceURL + ":3000/posts", {
        headers: {
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        credentials: "include"
    })
    const result = await response.json()
    return result
}

function makeUserContainer(Canidate, index, friends) {
    if (Canidate == username || Canidate == "admin") {
        return null
    }

    usernames.push(Canidate)
    const Template = document.getElementById("UserContainerTemplate")
    const Container = Template.content.cloneNode(true)
    Container.querySelector("div").querySelector("p").textContent = Canidate
    if(friends.includes(Canidate)) {
        Container.querySelector("div").querySelector("button").textContent = "Remove friend"
        Container.querySelector("div").querySelector("button").addEventListener("click", () => {RemoveFriend(index)})
    }
    else {
        Container.querySelector("div").querySelector("button").addEventListener("click", () => {AddFriend(index)})
    }



    UsersContainer.appendChild(Container)
    return ""
}

async function RemoveFriend(index) {
    await fetch(resourceURL + ":3000/RemoveFriend", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "PUT",
        body: JSON.stringify({username: username, Friend: usernames[index]})
    })
    location.assign(resourceURL + ":3000")
}

async function AddFriend(index) {
    await fetch(resourceURL + ":3000/AddFriend", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "PUT",
        body: JSON.stringify({username: username, newFriend: usernames[index]})
    })
    location.assign(resourceURL + ":3000")
}

async function search() {
    const UsernameToSearch = document.getElementById("SearchInput").value
    while(UsersContainer.firstChild) {
        UsersContainer.removeChild(UsersContainer.lastChild)
    }
    
    const response = await fetch(resourceURL + ":3000/SearchUser", {
        headers: {
            "Content-Type": "application/json"
        },
        method: "PATCH",
        body: JSON.stringify({Username: UsernameToSearch})
    })

    const result = await response.json()
    const user = await authorizeUser()

    let index = 0
    for (let i = 0; i < result.length; i++) {
        if (makeUserContainer(result[i].username, index, user.friends) == null) {
            continue
        } else {
            index++
        }
    }
}