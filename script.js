
// =====================================
// 1. CONNEXION A SUPABASE
// =====================================

const URL_SUPABASE = "https://fbhamxkzrpnhvulalmmx.supabase.co";

const CLE_SUPABASE = "sb_publishable_yczuSTJm612eC7H17YjyUw_tsjO496t";

const supabaseClient = window.supabase.createClient(
    URL_SUPABASE,
    CLE_SUPABASE
);


// =====================================
// 2. RECUPERER LES ELEMENTS HTML
// =====================================

let recherche = document.getElementById("recherche");
let categorie = document.getElementById("categorie");
let bibliotheque = document.getElementById("bibliotheque");
let nombre = document.getElementById("nombre");
let message = document.getElementById("message");
let formulaire = document.getElementById("formulaire");


// =====================================
// 3. CREER UNE CARTE DE PROMPT
// =====================================

function ajouterCarte(p) {

    // Eviter les doublons
    if (p.id && document.querySelector('[data-id="' + p.id + '"]')) {
        return;
    }

    let carte = document.createElement("article");
    carte.className = "carte";
    carte.dataset.categorie = p.categorie;

    if (p.id) {
        carte.dataset.id = p.id;
    }

    let nom = document.createElement("h3");
    nom.innerText = p.titre;

    let description = document.createElement("p");
    description.innerText = p.description;

    let texte = document.createElement("p");
    texte.className = "prompt";
    texte.innerText = p.texte;

    let bouton = document.createElement("button");
    bouton.className = "copier";
    bouton.innerText = "Copier le prompt";

    carte.append(nom, description, texte, bouton);

    bibliotheque.appendChild(carte);
}


// =====================================
// 4. CHARGER LES PROMPTS DE SUPABASE
// =====================================

async function chargerPrompts() {

    nombre.innerText = "Chargement des prompts...";

    const { data, error } = await supabaseClient
        .from("prompts")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {

        message.innerText = "Erreur de chargement : " + error.message;

        filtrer();
        return;
    }

    data.forEach(function(p) {
        ajouterCarte(p);
    });

    filtrer();

    message.innerText = "Bibliothèque chargée !";
}


// =====================================
// 5. RECHERCHER ET FILTRER
// =====================================

function filtrer() {

    let texte = recherche.value.toLowerCase();
    let choix = categorie.value;
    let compteur = 0;

    let cartes = document.querySelectorAll(".carte");

    cartes.forEach(function(carte) {

        let contenu = carte.innerText.toLowerCase();
        let type = carte.dataset.categorie;

        if (
            contenu.includes(texte) &&
            (choix === "toutes" || choix === type)
        ) {

            carte.classList.remove("cache");
            compteur++;

        } else {

            carte.classList.add("cache");

        }

    });

    nombre.innerText = compteur + " prompt(s) trouvé(s)";
}


// Détecter les changements

recherche.addEventListener("input", filtrer);

categorie.addEventListener("change", filtrer);


// =====================================
// 6. PUBLIER UN NOUVEAU PROMPT
// =====================================

formulaire.addEventListener("submit", async function(e) {

    e.preventDefault();

    let titre = document.getElementById("titre").value.trim();

    let description = document.getElementById("description").value.trim();

    let texte = document.getElementById("textePrompt").value.trim();

    let type = document.getElementById("nouvelleCategorie").value;

    // Verifier les informations

    if (
        titre.length < 2 ||
        titre.length > 80 ||
        description.length < 2 ||
        description.length > 200 ||
        texte.length < 5 ||
        texte.length > 5000
    ) {

        message.innerText = "Vérifie les informations du formulaire.";
        return;

    }

    let bouton = formulaire.querySelector("button");

    bouton.disabled = true;
    bouton.innerText = "Publication...";

    // Envoyer le prompt dans Supabase

    const { data, error } = await supabaseClient
        .from("prompts")
        .insert([{
            titre: titre,
            description: description,
            texte: texte,
            categorie: type
        }])
        .select()
        .single();

    bouton.disabled = false;
    bouton.innerText = "Publier mon prompt";

    // Gerer les erreurs

    if (error) {

        message.innerText = "Erreur de publication : " + error.message;
        return;

    }

    // Ajouter le prompt a la bibliotheque

    ajouterCarte(data);

    formulaire.reset();

    message.innerText = "Ton prompt a été publié pour tout le monde !";

    filtrer();

});


// =====================================
// 7. COPIER UN PROMPT
// =====================================

bibliotheque.addEventListener("click", async function(e) {

    if (e.target.classList.contains("copier")) {

        let texte = e.target.parentElement
            .querySelector(".prompt").innerText;

        try {

            await navigator.clipboard.writeText(texte);

            message.innerText = "Prompt copié !";

        } catch {

            message.innerText = "Impossible de copier le prompt.";

        }

    }

});


// =====================================
// 8. RECEVOIR LES NOUVEAUX PROMPTS
// =====================================

supabaseClient
    .channel("nouveaux-prompts")
    .on(
        "postgres_changes",
        {
            event: "INSERT",
            schema: "public",
            table: "prompts"
        },
        function(payload) {

            ajouterCarte(payload.new);

            filtrer();

        }
    )
    .subscribe(function(status) {

        if (status === "SUBSCRIBED") {
            console.log("Connexion en direct à Supabase réussie !");
        }

        if (status === "CHANNEL_ERROR") {
            console.error("Erreur de connexion Realtime.");
        }

    });


// =====================================
// 9. DEMARRER LE SITE
// =====================================

chargerPrompts();
