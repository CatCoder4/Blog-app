const Logout = document.getElementById("exit")
const signup = document.getElementById("signUp")
const dropdown = document.getElementsByClassName("dropdown")[0]
const postsContainer = document.getElementById("Posts")
const footer = document.querySelector("footer")
const createPostContainer = document.getElementById("createPostContainer")
const overlay = document.getElementById("Overlay")
const CreatePostForm = document.getElementById("MakePostForm")
const Inputs = document.querySelectorAll('input[type="text"]')
let AccountUsername;
let infoUl;
const resourceURL = "http://192.168.100.111"

document.querySelector('textarea').value = ""
Inputs.forEach(input => {
    input.value = ""
})

overlay.style.display = "none"
createPostContainer.style.display = "none"
dropdown.style.visibility = "hidden"
dropdown.style.block = "none"

const match = document.cookie.match(new RegExp('(^| )' + "Settings" + '=([^;]*)(;|$)'));
const CookieSettings = JSON.parse(match ? decodeURIComponent(match[2]) : null)
if (CookieSettings.DarkMode = true) {
    //DarkMode()
}

window.addEventListener("pageshow", e => {
    
    const ReloadNeeded = e.persisted || performance.getEntriesByType("navigation")[0].type == "back_forward"

    if (ReloadNeeded === true) {
        location.reload()
    }
})


window.onload = async function() {
    if(document.cookie == "") {
        initilizeStandardFrontend()
        return
    }
    const response = await fetch(resourceURL + ":3000/posts", {
        headers: {
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`,  
        },
        credentials: 'include'
    })
    if (response.status == 401 || response.status == 403) {
        initilizeStandardFrontend()
        return ''
    }

    let result = await response.json()
    if (result.admin === true) {
        //postsContainer.removeChild(postsContainer.lastChild)
        //postsContainer.removeChild(postsContainer.lastChild)
        postsContainer.appendChild(document.createElement('hr'))
        initializeAdminPortal()
        return
    }
    initializeUserInterface(result)

}

function initilizeStandardFrontend() {
    infoUl = document.getElementsByClassName("infoUl")
    for (let i = 0; i < infoUl.length; i++) {
            infoUl[i].style.visibility = "hidden"
    }
    footer.style.display = "none"
    Logout.textContent = "log in"
    Logout.onclick = login
    dropdown.children[0].children[2].style.display = "none"
    document.cookie = "refreshToken=;expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"

    const PostTemplate = document.getElementById("PostTemplate").content.cloneNode(true)
    const UsernameText = PostTemplate.getElementById("username")

    UsernameText.textContent = "not found"

    PostTemplate.querySelector("h2").textContent = "not found"
    PostTemplate.getElementById("PostContent").textContent = "you need to log in to view posts"

    postsContainer.appendChild(PostTemplate)
}

async function initializeAdminPortal() {
    console.log("you've entered the admin portal!")
    const response = await fetch(resourceURL + ":5500/users")
    document.querySelector('footer').style.display = "none"
    const users = await response.json()

    const Header = document.getElementById("AdminHeaderTemplate").content.cloneNode(true)
    postsContainer.appendChild(Header)

    const search = document.getElementById("UserSearchTemplate").content.cloneNode(true)
    postsContainer.appendChild(search)

    for (let i = 0; i < users.length; i++) {
        makeUserContainer(users[i].username)
    }
}

async function Search() {
    const UsernameToSearch = document.getElementById("SearchInput").value

    while (postsContainer.firstChild && postsContainer.childElementCount > 4) {
        postsContainer.removeChild(postsContainer.lastChild)
    }  

    const response = await fetch(resourceURL + ":3000/SearchUser", {
        headers: {
            "Content-Type": "application/json"
        },
        method: "PATCH",
        body: JSON.stringify({Username: UsernameToSearch})
    })

    const result = await response.json()
    
    for (let i = 0; i < result.length; i++) {
        makeUserContainer(result[0].username)
        
    }
}  


function GoToSettings() {
    location.assign(resourceURL + ":3000/Settings")
}

function makeUserContainer(username) {
    const userContainer = document.getElementById("UserContainerTemplate").content.cloneNode(true)

    const usernameText = userContainer.querySelector("p")
    usernameText.textContent = username

    const SeeMoreButton = userContainer.querySelector("button")

    SeeMoreButton.addEventListener("click", () => {
        SeeMore(username)
    })

    postsContainer.appendChild(userContainer)
}

async function initializeUserInterface(result) {

    signup.textContent = "Settings" //"Delete account"
    signup.onclick = GoToSettings//deleteAccount

    let posts = result.posts
    AccountUsername = result.username

    const res = await fetch(resourceURL + ":5500/CheckUserBanStatus", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`, 
        },
        method: "PUT",
        body: JSON.stringify({username: AccountUsername})
    })


    if (res.status == 204) {
        document.cookie = "refreshToken=;expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
        localStorage.clear()
        location.reload()
    }
    else if(res.status == 201) {
        window.alert("You've been warned by an admin. Please be respectful, Continuing may result in a ban")
    }


    const response = await fetch(resourceURL + ":3000/AuthorizeAndReturn", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`,  
        },
        credentials: 'include',
        method: "POST",
        body: JSON.stringify({ProfileUsername: AccountUsername})
    })

    const imageSrc = await response.json()

    document.getElementById("UserPfp").src = imageSrc.profilePicturePath
    document.getElementById("UserPfp").onclick = () => {
        location.assign(resourceURL + ":3000/profile/" + AccountUsername)
    }

    if (!posts[0]) {
        const PostTemplate = document.getElementById("PostTemplate").content.cloneNode(true)
        const UsernameText = PostTemplate.getElementById("username")

        UsernameText.textContent = AccountUsername

        PostTemplate.querySelector("h2").textContent = "You have no posts."
        PostTemplate.getElementById("PostContent").textContent = "How about you make some."

        postsContainer.appendChild(PostTemplate)
        return
    }
    for (let i = 0; i < posts.length; i++) {
        //try {
            await makePost(i, posts)        
        //} catch (error) {
         //   console.error("error in making posts")
         //   continue  
        //}
    }
    infoUl = document.getElementsByClassName("infoUl")
    for (let i = 0; i < infoUl.length; i++) {
        infoUl[i].style.visibility = "hidden"
    }

    //DarkMode()
}

function SeeMore(username) {
    location.replace(resourceURL + ":3000/profile/" + username)
}

async function makePost(i, posts) {
    const response = await fetch(resourceURL + ":3000/AuthorizeAndReturn", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`,  
        },
        credentials: 'include',
        method: "POST",
        body: JSON.stringify({ProfileUsername: posts[i].username})
    })

    const result = await response.json()

    let Username = ""
    if (result.DisplayName != "") {
        Username = result.DisplayName
    }
    else {
        Username = posts[i].username
    }


    const PostTemplate = document.getElementById("PostTemplate").content.cloneNode(true)
    const UserImage = PostTemplate.querySelector("img")
    const UsernameText = PostTemplate.getElementById("username")

    UserImage.src = result.profilePicturePath
    UserImage.onclick = () => {
        location.assign(resourceURL + ":3000/profile/" + posts[i].username)
    }

    UsernameText.textContent = Username

    if (Username == AccountUsername) {
        const template = document.getElementById("infoDropdownTemplate")
        const info = template.content.cloneNode(true)
        let ul = info.querySelector(".infoUl").querySelectorAll("li")
        ul[0].addEventListener('click', () => {DeletePost(posts[i].content, posts[i].title)})
        
        info.querySelector('.infoDrop').setAttribute("index", i)
        info.querySelector(".infoDrop").setAttribute("onclick", `showInfoDropdown(${i})`);


        PostTemplate.getElementById("InfoHeader").appendChild(info)
        //PostHeader.appendChild(usernameContainer)
        //PostHeader.appendChild(document.createElement('div'))
        //PostHeader.appendChild(info)     
    }

    PostTemplate.querySelector("h2").textContent = posts[i].title
    PostTemplate.getElementById("PostContent").textContent = posts[i].content

    postsContainer.appendChild(PostTemplate)

    // ------------------------------------

    /*const PostContainer = document.createElement("div")

    const PostHeader = document.createElement("div")
    PostHeader.className = "PostHeader"

    const usernameContainer = document.createElement("div")
    usernameContainer.className = "usernameContainer"

    const pfp = document.createElement("img")
    pfp.className = "pfp"
    pfp.src = result.profilePicturePath
    pfp.alt = ""
    pfp.onclick = () => {
        location.assign(resourceURL + ":3000/profile/" + posts[i].username)
    }

    const username = document.createElement("p")
    username.className = "username"
    username.textContent = posts[i].username
    usernameContainer.appendChild(pfp)
    usernameContainer.appendChild(username)

    if (posts[i].username == AccountUsername) {
        const template = document.getElementById("infoDropdownTemplate")
        const info = template.content.cloneNode(true)
        let ul = info.querySelector(".infoUl").querySelectorAll("li")
        ul[0].addEventListener('click', () => {DeletePost(posts[i].content, posts[i].title)})
        
        info.querySelector('.infoDrop').setAttribute("index", i)
        info.querySelector(".infoDrop").setAttribute("onclick", `showInfoDropdown(${i})`);


        PostHeader.appendChild(usernameContainer)
        PostHeader.appendChild(document.createElement('div'))
        PostHeader.appendChild(info)     
    }
    else {
        PostHeader.appendChild(usernameContainer)
        PostHeader.appendChild(document.createElement('div'))
    }



    const title = document.createElement("h2")
    title.className = "title"
    title.textContent = posts[i].title

    const postContent = document.createElement("p")
    postContent.className = "PostContent"
    postContent.textContent = posts[i].content

    const divider = document.createElement("hr")


    PostContainer.appendChild(PostHeader)
    PostContainer.appendChild(title)
    PostContainer.appendChild(postContent)
    PostContainer.appendChild(divider)
    postsContainer.appendChild(PostContainer)*/
}

async function DeletePost(content, title) {
    if (!window.confirm(`are you sure you wanna delete this post. Post ${title}`)) return false 
    const response = await fetch(resourceURL + ":3000/deletePost", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        method: "DELETE",
        body: JSON.stringify({content: content, title: title, username: AccountUsername})
    })
    location.reload()
}

function showInfoDropdown(i) {
    if(infoUl[i].style.visibility == "hidden") {
        infoUl[i].style.visibility = "visible"
    }
    else {
        infoUl[i].style.visibility = "hidden"
    }
}

function showFooter() {
    footer.style.height = "59px"
    document.getElementById("newPostBtn").style.visibility = "visible"
    document.getElementById("hideFooter").style.transform =  "rotate(90deg)"
    document.getElementById("hideFooter").onclick = hideFooter
}

function hideFooter() {
    footer.style.height = "0px"
    document.getElementById("newPostBtn").style.visibility = "hidden"
    document.getElementById("hideFooter").style.transform = "rotate(270deg)"
    document.getElementById("hideFooter").onclick = showFooter
}


// TODO: make this function do something
function createPost() {
    overlay.style.display = "block"
    createPostContainer.style.display = "block"
}

function CancelMakePost() {
    overlay.style.display = "none"
    createPostContainer.style.display = "none"  
}

async function deleteAccount() {
    if (!window.confirm("Delete account. Are you sure?")) return false
    if(window.prompt("are you sure, if you are sure type your username") != AccountUsername) return false
    let raw = document.cookie.split("=")[1]
    let token = raw.slice(1, -1)
    const response = await fetch(resourceURL + ":5500/deleteAccount", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        body: JSON.stringify({username: AccountUsername, token: token})
    })

    document.cookie = "refreshToken=;expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
    localStorage.clear()
    location.reload()
}

async function logout () {
    let raw = document.cookie.split("=")[1]
    let token = raw.slice(1, -1)
    await fetch(resourceURL + ":5500/logout", {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({"token": token})
    })
    document.cookie = "refreshToken=;expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;"
    localStorage.clear()
    location.reload()
}

function login() {
    location.assign(resourceURL + ":3000/login")
}


function signUp() {
    location.assign(resourceURL + ":3000/sign%20up")
}

function ShowDropdown() {
    if (dropdown.style.block == "none") {
        dropdown.style.visibility = "visible"
        dropdown.style.block = "block"
    }
    else {
        dropdown.style.visibility = "hidden"
        dropdown.style.block = "none"
    }
}

CreatePostForm.removeEventListener("submit", handleAddNewPost)
CreatePostForm.addEventListener("submit", handleAddNewPost)

async function handleAddNewPost(e) {
    e.preventDefault()
    const title = document.getElementById("TitleInput").value
    const content = document.getElementById("ContentInput").value
    const response = await fetch(resourceURL + ":3000/makePost", {
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${JSON.parse(localStorage.getItem("WebsiteAccessToken"))}`
        },
        body: JSON.stringify({Title: title, Content: content, Username: AccountUsername}),
        method: "POST"
    })
    if (response.status == 500) {
        console.error("Internal Server Error; Couldn't create new database entry")
        return false
    }
    location.reload()
}

function DarkMode() {
    document.querySelector("body").style.backgroundColor = "#333234"
    const text = document.querySelectorAll("p, h2, h3, h4, label")
    const buttons = document.querySelectorAll("button")
    text.forEach(paragraph => {
        paragraph.style.color = "#ffffffc1"
    })
    buttons.forEach(button => {
        button.style.backgroundColor = "#69666a"
    })
    document.querySelector("footer").style.backgroundColor = "#848184"
}


