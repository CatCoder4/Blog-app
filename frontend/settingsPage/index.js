const MainContainer = document.getElementById("MainContainer")

const resourceURL = "http://192.168.100.111"

const settings = {}//JSON.parse(document.cookie.split(";")[0].split("=")[1])

// enums
const SettingMenuEnum = Object.freeze({
    ProfileSetting: 0,
    AcccountSetting: 1,
    UserInterfaceSetting: 2
})

window.onload = function() {
    if (document.cookie.includes("refreshToken=") === false) {
        location.replace(resourceURL + ":3000")
    }

    const templates = document.querySelectorAll("template")
    let HTMlsettings = templates[SettingMenuEnum.ProfileSetting].content.cloneNode(true)
    document.getElementById("SettingSelectMenu").querySelectorAll("button")[SettingMenuEnum.ProfileSetting].style.backgroundColor = "#e8dfd2b6"

    MainContainer.appendChild(HTMlsettings)
}

async function TogglePrivate() {
    const SettingContainer = document.getElementById("SettingContainers")

    const checkBox = SettingContainer.querySelector("input[type=checkbox]")

    const Private = checkBox.checked ? true : false

    const response = await fetch(resourceURL + ":3000/TogglePrivate", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`, 
        },
        method: "PUT",
        body: JSON.stringify({Private})
    })
}

function ToggleDark() {
    const SettingContainer = document.getElementById("SettingContainers")

    const checkBox = SettingContainer.querySelector("input[type=checkbox]")

    settings.dark = checkBox.checked ? true : false

    document.cookie = "Settings=" + JSON.stringify(settings) + ";path=/"
}

function ShowDisplayNameWindow() {
    document.getElementById("blurOverlay").style.visibility = "visible"
    const DisplaynameWin = document.getElementById("ChangeDisplaynNameWindowTemplate").content.cloneNode(true)

    MainContainer.appendChild(DisplaynameWin)
}

function ShowChangePasswordWindow() {
    document.getElementById("blurOverlay").style.visibility = "visible"
}

async function ChangeDisplayName() {
    const Info = document.getElementById("DisplayNameInfo")
    const NewDisplayName = document.getElementById("NewName").value
    const retypedName = document.getElementById("retype").value

    if (NewDisplayName != retypedName) {
        Info.textContent = "Inputs are not the same as each other. check again"
        return;
    }

    Info.textContent = ""
    console.log(NewDisplayName, retypedName)
    const response = await fetch(resourceURL + ":3000/ChangeDisplayName", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`, 
        },
        method: "PUT",
        body: JSON.stringify({NewDisplayName}),
        credentials: "include"
    })


    backOutOfWindow()
}

async function ChangePassword() {
    document.getElementById("blurOverlay").style.visibility = "visible"
    const OldPassword = window.prompt("Write your old password")
    const NewPassword = window.prompt("Write your new password")
    if(window.prompt("Rewrite new password") != NewPassword) return;
    if(!window.confirm("Are you sure you want " + NewPassword + " as your password name")) return;
    
    const response = await fetch(resourceURL + ":3000/ChangePassword", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`, 
        },
        method: "PUT",
        body: JSON.stringify({NewPassword, OldPassword}),
        credentials: "include"
    })
}

async function DeleteAccount() {
    if (!window.confirm("Delete account. Are you sure?")) return false
    const username = window.prompt("are you sure, if you are sure type your username")
    let raw = document.cookie.split("=")[2]
    let token = raw.slice(1, -1)
    const response = await fetch(resourceURL + ":5500/deleteAccount", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        body: JSON.stringify({username, token: token})
    })

    document.cookie = "refreshToken=;expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
    localStorage.clear()
    location.reload()
}

function ChangeMenu(MenuIndex) {
    MainContainer.removeChild(MainContainer.lastChild)
    MainContainer.removeChild(MainContainer.lastChild)
    const templates = document.querySelectorAll("template")
    HTMlsettings = templates[MenuIndex].content.cloneNode(true)
    const SettingChoices = document.getElementById("SettingSelectMenu").querySelectorAll("button")

    switch (MenuIndex) {
        case SettingMenuEnum.ProfileSetting:
            SettingChoices.forEach(choice => {
                choice.style.backgroundColor = "#fffae566"
            })      
            SettingChoices[SettingMenuEnum.ProfileSetting].style.backgroundColor = "#e8dfd2b6"    
            break;
        case SettingMenuEnum.AcccountSetting:
            SettingChoices.forEach(choice => {
                choice.style.backgroundColor = "#fffae566"
            })      
            SettingChoices[SettingMenuEnum.AcccountSetting].style.backgroundColor = "#e8dfd2b6"    
            break;
        case SettingMenuEnum.UserInterfaceSetting:
            SettingChoices.forEach(choice => {
                choice.style.backgroundColor = "#fffae566"
            })      
            SettingChoices[SettingMenuEnum.UserInterfaceSetting].style.backgroundColor = "#e8dfd2b6"    
            break;  
        default:
            break;
    }

    MainContainer.appendChild(HTMlsettings)
}

function backOutOfWindow() {
    if (document.getElementById("ChangeDisplaynNameWindow")) {
        MainContainer.removeChild(document.getElementById("ChangeDisplaynNameWindow"))   
    }
    else {
        MainContainer.removeChild(document.getElementById("ChangePasswordWindow"))
    }


    document.getElementById("blurOverlay").style.visibility = "hidden"
}