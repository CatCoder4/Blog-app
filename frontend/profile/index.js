const dropdown = document.getElementById("dropdown")
const usernameText = document.getElementById("username")
const profilePictureInput = document.getElementById("ProfilePictureUploadInput")
const DropdownList = document.getElementById("dropdownList")
const MutualFriendList = document.getElementById("MutualFriendList")
const DescriptionParagraph = document.getElementById("Description")
const ProfilePicture = document.getElementById("ProfilePicture")
const ConfirmEditButton = document.getElementById("ConfirmEditButton")
const MutualFriendContainer = document.getElementById("MutualFriendContainer")

// buttons
const BanButton = document.getElementById("BanButton")
const WarningButton = document.getElementById("WarningButton")
const DeleteButton = document.getElementById("DeleteButton")
const AddFriendButton = document.getElementById("AddFriend")
const EditDescription = document.getElementById("EditDescription")
const EditImageButton = document.getElementById("EditImageButton")

const resourceURL = "http://192.168.100.111"

window.onload = async function() {
    let username = window.location.pathname.split("/")[window.location.pathname.split("/").length - 1]
    username = username.replace("%20", " ")
    usernameText.innerHTML = "<b>" + username + "</b>"
    dropdown.style.display = "None"

    const response = await fetch(resourceURL + ":3000/AuthorizeAndReturn", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`,  
        },
        credentials: 'include',
        method: "POST",
        body: JSON.stringify({ProfileUsername: usernameText.textContent})
    })

    const result = await response.json()

    if (result.DisplayName != "") {
        document.getElementById("DisplayName").textContent = result.DisplayName
    }

    if (usernameText.textContent == result.username) {
        MutualFriendContainer.style.display = "none"
    }

    DescriptionParagraph.textContent = result.description
    if (result.description === null || result.description == "") {
        DescriptionParagraph.textContent = "No description"
    }
    console.log(result.profilePicturePath)
    ProfilePicture.src = result.profilePicturePath

    InitilizeMainFunctions(result.admin, result.username, result.friends)
}

async function InitilizeMainFunctions(admin, username, friends) {
    console.log(admin)
    if(admin) {
        AddFriendButton.parentElement.remove()
        EditImageButton.style.display = "none"
        EditDescription.parentElement.remove()

        BanButton.onclick = function() {
            BanUser()
        }

        WarningButton.onclick = function() {
            WarnUser()
        }
    }
    else if(username == usernameText.textContent) {
        BanButton.parentElement.remove()
        WarningButton.parentElement.remove()
        DeleteButton.parentElement.remove()
        AddFriendButton.parentElement.remove()
        

        EditDescription.onclick = ShowEditDescription
    }
    else {
        BanButton.parentElement.remove()
        WarningButton.parentElement.remove()
        DeleteButton.parentElement.remove()
        EditImageButton.style.display = "none"
        EditDescription.parentElement.remove()
        
        if (friends.includes(usernameText.textContent)) {
            AddFriendButton.textContent = "Remove friend"
            AddFriendButton.onclick = function() {
                RemoveFriend(username)
            }      
        }
        else {
            AddFriendButton.textContent = "Add friend"
            AddFriendButton.onclick = function() {
                AddFriend(username)
            }
        }


        const response = await fetch(resourceURL + ":5500/FriendOfUser", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({username: usernameText.textContent})
        })

        const result = await response.json()

        const MutualFriends = friends.filter(friend => result[0].friends.includes(friend))


        for (let i = 0; i < MutualFriends.length; i++) {
            const li = document.createElement("li")
            li.innerHTML = MutualFriends[i]
            li.classList.add("ListItems")
            MutualFriendList.appendChild(li)
        }
    }
}

async function BanUser() {
    if (!window.confirm("Delete account. Are you sure?")) return false
    if(window.prompt("are you sure, if you are sure type the username of the desired user") != usernameText.textContent) return false

    await fetch(resourceURL + ":5500/IssueBan", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "DELETE",
        body: JSON.stringify({username: usernameText.textContent})
    }) 
}

async function WarnUser() {
    if (!window.confirm("Warn account. Are you sure?")) return false

    await fetch(resourceURL + ":5500/IssueWarning", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "DELETE",
        body: JSON.stringify({username: usernameText.textContent})
    }) 
}

async function RemoveFriend(username) {
    await fetch(resourceURL + ":3000/RemoveFriend", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        credentials: "include",
        method: "PUT",
        body: JSON.stringify({username: username, Friend: usernameText.textContent})
    })
    location.assign(resourceURL + ":3000")
}

async function AddFriend(username) {
    await fetch(resourceURL + ":3000/AddFriend", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        credentials: "include",
        method: "PUT",
        body: JSON.stringify({username: username, newFriend: usernameText.textContent})
    })
    location.assign(resourceURL + ":3000")
}

function ShowEditDescription() {
    DescriptionParagraph.contentEditable = true
    DescriptionParagraph.style.border = "solid 1px black"
    ConfirmEditButton.style.visibility = "visible"
}

async function StopEditDescription() {
    DescriptionParagraph.contentEditable = false
    DescriptionParagraph.style.border = "none"

    console.log(DescriptionParagraph.textContent)
    const response = await fetch(resourceURL + ":3000/SaveDescription", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "PUT",
        body: JSON.stringify({username: usernameText.textContent, NewDescription: DescriptionParagraph.textContent})
    })

    ConfirmEditButton.style.visibility = "hidden"
    location.reload()
}


function RevealDropdown() {
    if (dropdown.style.display == "none") {
        dropdown.style.display = "block"
    } else {
        dropdown.style.display = "none"
    }
}



async function SaveNewPhoto(Image) {
    const Fetchdata = new FormData()
    Fetchdata.append('file', Image)

    const response = await fetch(resourceURL + ":3000/UploadImage", {
        headers: {
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "POST",
        body: Fetchdata
    })
    if (!response.ok) {
        console.log("Server error")
    }

    location.reload()
}


profilePictureInput.addEventListener("change", e => {
    if (e.target.files[0]) {
        SaveNewPhoto(e.target.files[0])
    }
})