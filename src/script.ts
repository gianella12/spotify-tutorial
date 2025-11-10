async function main() {
    const clientId = "32bf718f11af404690971401219c3e57"
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    console.log("Código de autorización:", code);
    if (!code) {
        redirectToAuthCodeFlow(clientId);
    } else {
        try {
            const accessToken = await getAccessToken(clientId, code);
            const profile = await fetchProfile(accessToken);
            console.log("Perfil del usuario:", profile);
            populateUI(profile);
        } catch (error) {
            console.error("Error al obtener el perfil:", error);
        }

    }
}
main();

export async function redirectToAuthCodeFlow(clientId: string) {
    const verifier = generateCodeVerifier(128);
    const challenge = await generateCodeChallenge(verifier);

    localStorage.setItem("verifier", verifier);

    const params = new URLSearchParams();
    params.append("client_id", clientId);
    params.append("response_type", "code");
    params.append("redirect_uri", "http://127.0.0.1:5173/");
    params.append("scope", "user-read-private user-read-email");
    params.append("code_challenge_method", "S256");
    params.append("code_challenge", challenge);

    document.location = `https://accounts.spotify.com/authorize?${params.toString()}`;
}

function generateCodeVerifier(length: number) {
    let text = '';
    let possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

    for (let i = 0; i < length; i++) {
        text += possible.charAt(Math.floor(Math.random() * possible.length));
    }
    return text;
}

async function generateCodeChallenge(codeVerifier: string) {
    const data = new TextEncoder().encode(codeVerifier);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return btoa(String.fromCharCode.apply(null, [...new Uint8Array(digest)]))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

export async function getAccessToken(clientId: string, code: string): Promise<string> {
    const verifier = localStorage.getItem("verifier");

    const params = new URLSearchParams();
    params.append("client_id", clientId);
    params.append("grant_type", "authorization_code");
    params.append("code", code);
    params.append("redirect_uri", "http://127.0.0.1:5173/");
    params.append("code_verifier", verifier!);

    const result = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params
    });

    const { access_token } = await result.json();
    console.log(access_token);
    return access_token;
}

async function fetchProfile(token: string): Promise<any> {
    const result = await fetch("https://api.spotify.com/v1/me", {
        method: "GET", headers: { Authorization: `Bearer ${token}` }
    });
    searchSpotify("Imagine Dragons", token);
    return await result.json();
}

function populateUI(profile: UserProfile) {
    document.getElementById("displayName")!.innerText = profile.display_name;
    if (profile.images[0]) {
        const profileImage = new Image(200, 200);
        profileImage.src = profile.images[0].url;
        document.getElementById("avatar")!.appendChild(profileImage);
    }
    document.getElementById("id")!.innerText = profile.id;
    document.getElementById("email")!.innerText = profile.email;
    document.getElementById("uri")!.innerText = profile.uri;
    document.getElementById("uri")!.setAttribute("href", profile.external_urls.spotify);
    document.getElementById("url")!.innerText = profile.href;
    document.getElementById("url")!.setAttribute("href", profile.href);
    document.getElementById("imgUrl")!.innerText = profile.images[0]?.url ?? '(no profile image)';
}

async function searchSpotify(query: string, accessToken: string) {
    const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=10`;

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'authorization': `Bearer ${accessToken}`,
            "Content-Type": "application/json"

        }
    });
    const data = await response.json();
    console.log('esto es data', data)
    if (!data.tracks) {
        console.error("Error en la respuesta de Spotify:", data.error?.message || "Token inválido o expirado");
        return;
    }
    // tendria que hacer un forEach que recorra data.tracks.item y mostrar guardar la informacion que quiero mostrar 
    const listaRespuesta = data.tracks.items;

    listaRespuesta.forEach((item: any) => {
        console.log(`Track Name: ${item.name}, Artist: ${item.artists[0].name}`);

        document.getElementById("nombre")!.innerText =`Track Name: ${item.name}`;
         document.getElementById("artista")!.innerText =`Artist: ${item.artists[0].name}`;
    })
}