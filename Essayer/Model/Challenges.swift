import Foundation

/// Les défis du jour. Tout le monde a le même défi le même jour.
///
/// Un jour sur quatre, c'est un défi de la saison (24 par saison, donc aucun
/// ne revient dans la même saison). Les autres jours, c'est un défi général,
/// pris dans un ordre mélangé une fois pour toutes : il y en a assez pour
/// qu'un même défi ne revienne qu'environ une fois par an.
enum Challenges {
    static let general: [String] = [
        "Écris un mot sur un papier, prends-le en photo et envoie-le à quelqu'un que tu aimes bien.",
        "Appelle quelqu'un que tu n'as pas appelé depuis longtemps.",
        "Dis merci à quelqu'un pour une chose précise.",
        "Fais un compliment sincère à quelqu'un que tu ne connais pas.",
        "Envoie une vieille photo à la personne qui est dessus.",
        "Demande à quelqu'un comment ça va, vraiment, et écoute la réponse.",
        "Marche dix minutes sans ton téléphone.",
        "Cuisine quelque chose pour quelqu'un.",
        "Écris à quelqu'un qui t'a aidé un jour, même il y a longtemps.",
        "Laisse un mot gentil quelque part pour la personne qui le trouvera.",
        "Envoie un message vocal plutôt qu'un texto.",
        "Pardonne-toi une petite erreur d'hier.",
        "Demande un conseil à quelqu'un dont tu admires le travail.",
        "Apprends le prénom de quelqu'un que tu croises souvent.",
        "Raconte une blague à quelqu'un, même une nulle.",
        "Range un tiroir et donne ce qui ne te sert plus.",
        "Envoie une chanson à quelqu'un en lui disant à quoi elle te fait penser.",
        "Regarde le ciel pendant une minute entière.",
        "Dis non à quelque chose qui ne te fait pas envie.",
        "Propose ton aide à un voisin.",
        "Écris trois choses qui se sont bien passées aujourd'hui.",
        "Souhaite une belle journée à la personne qui te sert un café.",
        "Rappelle à quelqu'un un bon souvenir que vous avez en commun.",
        "Goûte un plat que tu n'as jamais mangé.",
        "Prends un autre chemin pour rentrer.",
        "Écris une carte postale et poste-la.",
        "Dessine quelque chose, même mal, et envoie-le à quelqu'un.",
        "Remarque une chose que quelqu'un fait bien, et dis-le-lui.",
        "Lis une page d'un livre que tu as abandonné.",
        "Envoie un message à quelqu'un juste pour dire que tu penses à cette personne.",
        "Dis à quelqu'un ce que tu admires chez cette personne.",
        "Fais une pause de cinq minutes, les yeux fermés.",
        "Demande à un proche de te raconter une histoire de son enfance.",
        "Prends une minute pour remercier ton corps de tout ce qu'il fait pour toi.",
        "Apprends à dire merci dans une nouvelle langue.",
        "Partage un repas sans écran.",
        "Laisse passer quelqu'un devant toi dans une file.",
        "Réponds au message que tu repousses depuis des jours.",
        "Excuse-toi pour quelque chose que tu regrettes.",
        "Photographie une chose belle que personne ne remarque.",
        "Écris une lettre à toi-même dans un an.",
        "Chante sous la douche, fort.",
        "Invite quelqu'un à marcher avec toi.",
        "Dis « je t'aime » à quelqu'un qui ne s'y attend pas.",
        "Arrose une plante, ou adopte-en une.",
        "Apprends quelque chose de nouveau en dix minutes.",
        "Remercie quelqu'un qui fait un métier qu'on ne remercie jamais.",
        "Écoute un album en entier, sans rien faire d'autre.",
        "Envoie un message à ta famille, sans raison particulière.",
        "Fais rire quelqu'un.",
        "Dis bonjour à tes voisins.",
        "Note l'idée qui te trotte dans la tête depuis longtemps.",
        "Recommande un livre ou un film à quelqu'un, en expliquant pourquoi.",
        "Prends des nouvelles de quelqu'un qui traverse une période difficile.",
        "Fais cinq minutes de la chose que tu repousses depuis une semaine.",
        "Souris à la première personne que tu croises.",
        "Laisse un avis sympa à un petit commerce que tu aimes.",
        "Écris un haïku sur ta journée : cinq, sept, cinq syllabes.",
        "Parle à quelqu'un d'une personne qui t'a marqué, et pourquoi.",
        "Demande de l'aide pour quelque chose, même tout petit.",
        "Écris le prénom de cinq personnes qui comptent pour toi, et contacte l'une d'elles.",
        "Demande à un collègue comment s'est passé son week-end, et écoute vraiment.",
        "Tiens la porte à quelqu'un, avec un sourire.",
        "Envoie une carte d'anniversaire en avance.",
        "Note un compliment qu'on t'a fait et que tu n'as jamais oublié.",
        "Découvre une chanson d'un pays que tu ne connais pas.",
        "Prends en photo ton endroit préféré du quartier.",
        "Écris un message de remerciement à un ancien collègue.",
        "Mange un fruit en prenant le temps de le goûter vraiment.",
        "Range ton bureau en cinq minutes chrono.",
        "Pose une question à quelqu'un sur sa passion.",
        "Écris une liste de dix choses qui te font sourire.",
        "Appelle un grand-parent ou une personne âgée de ton entourage.",
        "Fais un petit dessin sur un post-it et colle-le quelque part.",
        "Apprends une expression japonaise.",
        "Dis bonjour en regardant les gens dans les yeux toute la journée.",
        "Offre ta place assise dans les transports.",
        "Écris un mot d'encouragement à quelqu'un qui passe un examen ou un entretien.",
        "Partage une astuce utile avec quelqu'un.",
        "Fais une promenade en remarquant cinq couleurs différentes.",
        "Prépare le petit-déjeuner de quelqu'un.",
        "Raconte à quelqu'un comment vous vous êtes rencontrés.",
        "Envoie une photo de ton ciel à quelqu'un qui habite loin.",
        "Éteins ton téléphone pendant une heure.",
        "Fais la liste des personnes que tu aimerais remercier cette année.",
        "Lis un poème à voix haute.",
        "Écris la recette d'un plat de ton enfance et partage-la.",
        "Offre un livre que tu as aimé.",
        "Félicite quelqu'un pour une réussite, même petite.",
        "Fais un détour pour passer devant un bel endroit.",
        "Dis merci à la personne qui conduit ton bus.",
        "Apprends à plier un origami.",
        "Envoie un message à quelqu'un que tu connais depuis l'enfance.",
        "Glisse un mot gentil dans la boîte aux lettres d'un voisin.",
        "Demande à quelqu'un quel est son meilleur souvenir de l'année.",
        "Fais une sieste de vingt minutes, sans culpabiliser.",
        "Écris trois qualités d'une personne qui t'agace.",
        "Donne un vêtement que tu ne portes plus.",
        "Joue à un jeu de société avec quelqu'un.",
        "Laisse un message sincère à un artiste dont tu aimes le travail.",
        "Cherche l'origine de ton prénom.",
        "Regarde une vidéo drôle avec quelqu'un et partagez un fou rire.",
        "Sois la première personne à dire pardon.",
        "Note une chose que tu as apprise aujourd'hui.",
        "Mets une chanson que tu aimes et danse dessus.",
        "Dis à l'un de tes parents ce qu'il ou elle t'a transmis de plus beau.",
        "Prépare une surprise toute simple pour quelqu'un.",
        "Pose une question que tu n'as jamais osé poser.",
        "Rends un objet emprunté depuis longtemps.",
        "Écris à une personne avec qui le lien s'est distendu.",
        "Fais la vaisselle de quelqu'un d'autre.",
        "Remarque trois belles choses sur ton trajet.",
        "Apprends à dire bonjour dans la langue d'un voisin ou d'un collègue.",
        "Offre un café à quelqu'un, sans raison.",
        "Écris ce que tu ferais si tu n'avais pas peur.",
        "Fais un premier pas vers un projet que tu reportes.",
        "Dis à quelqu'un en quoi cette personne t'inspire.",
        "Plante une graine, même dans un pot.",
        "Ramasse un déchet dans la rue.",
        "Prends en photo un détail de chez toi que tu aimes.",
        "Raconte une histoire à un enfant.",
        "Demande à quelqu'un de te recommander un livre.",
        "Écoute quelqu'un sans donner de conseil.",
        "Cuisine avec ce qu'il reste dans le frigo.",
        "Écris un compliment anonyme et laisse-le là où il sera trouvé.",
        "Souhaite une bonne journée à trois personnes.",
        "Prends le temps de regarder un coucher de soleil.",
        "Respire profondément dix fois, lentement.",
        "Fais la liste de tes petites victoires de la semaine.",
        "Raconte à quelqu'un un moment où tu as eu du courage.",
        "Envoie une photo drôle à quelqu'un qui a besoin de rire.",
        "Range une étagère de livres et redécouvre un titre oublié.",
        "Écris le nom d'une personne que tu admires, et pourquoi.",
        "Apprends une devinette et pose-la à quelqu'un.",
        "Complimente quelqu'un sur un plat qu'on t'a préparé.",
        "Écoute les bruits autour de toi pendant deux minutes.",
        "Invite quelqu'un à déjeuner.",
        "Remercie quelqu'un de ta famille pour un geste du quotidien.",
        "Dis du bien d'un collègue à quelqu'un qui compte pour son travail.",
        "Écris une lettre que tu n'enverras pas, juste pour vider ton cœur.",
        "Prends le temps de bien faire ton lit ce matin.",
        "Partage un repas avec quelqu'un qui mange souvent sans compagnie.",
        "Aide quelqu'un à porter quelque chose.",
        "Envoie un message vocal où tu chantes, même faux.",
        "Écris trois choses que tu aimes chez toi.",
        "Fais un câlin à quelqu'un qui en a besoin.",
        "Visite un coin de ta ville que tu ne connais pas.",
        "Mets de la musique et cuisine en chantant.",
        "Dis à quelqu'un que tu es fier ou fière de cette personne.",
        "Partage une découverte récente avec un proche.",
        "Achète quelque chose chez un petit producteur ou un artisan.",
        "Prends une photo d'une personne que tu aimes et envoie-la-lui.",
        "Dis oui à une invitation que tu aurais refusée.",
        "Écris un message de soutien à quelqu'un qui se lance dans un projet.",
        "Regarde les étoiles quelques minutes.",
        "Rassemble trois objets qui comptent pour toi et raconte leur histoire.",
        "Fais la liste des lieux que tu rêves de voir.",
        "Lis un article sur un sujet que tu ne connais pas du tout.",
        "Laisse un petit mot de remerciement à la personne qui fait le ménage là où tu travailles.",
        "Fais une blague gentille à ton entourage.",
        "Demande à quelqu'un ce qui l'a rendu heureux cette semaine.",
        "Fais quelque chose de ta main la moins habile.",
        "Reprends un vieux loisir pendant quinze minutes.",
        "Envoie un mot de remerciement à un commerçant.",
        "Rassure quelqu'un qui stresse.",
        "Quand on te demande comment ça va, retourne vraiment la question.",
        "Laisse un livre dans un lieu public, avec un mot pour la prochaine personne.",
        "Souris à ton reflet dans le miroir.",
        "Mets un message gentil en fond d'écran de ton téléphone.",
        "Prépare une liste de musiques pour quelqu'un.",
        "Excuse-toi pour une petite maladresse.",
        "Consacre dix minutes à une personne âgée.",
        "Avant de dormir, note ce que tu as fait de bien aujourd'hui.",
        "Écris un petit poème pour quelqu'un.",
        "Joue dehors comme un enfant pendant cinq minutes.",
        "Fais la liste des choses dont tu es fier ou fière.",
        "Appelle quelqu'un juste pour l'écouter.",
        "Prends un repas dehors.",
        "Propose ton aide pour une tâche que personne n'aime faire.",
        "Apprends quelque chose à quelqu'un.",
        "Laisse un enfant t'apprendre quelque chose.",
        "Remercie la personne qui t'a fait découvrir ton métier ou ta passion.",
        "Coupe les écrans trente minutes avant de dormir.",
        "Partage ton dessert.",
        "Dis « bien joué » à quelqu'un.",
        "Écris le souvenir le plus drôle de ton enfance.",
        "Range ton téléphone dans un tiroir pendant une soirée.",
        "Va dire bonjour à la personne qui vient d'arriver dans ton immeuble ou ton équipe.",
        "Fais une bonne action sans le dire à personne.",
        "Écris la liste des chansons qui te mettent de bonne humeur.",
        "Colle un mot de gratitude sur le frigo.",
        "Envoie un message à un ancien voisin.",
        "Donne une heure de ton temps à une association.",
        "Apprends les paroles d'une chanson que tu aimes.",
        "Prends soin d'un objet : répare-le, recouds-le ou nettoie-le.",
        "Ralentis : fais tout un peu plus lentement pendant une heure.",
        "Raconte à quelqu'un ce que tu aimes dans ton travail.",
        "Invite un collègue à prendre un café.",
        "Demande à quelqu'un le nom de son chien.",
        "Fais la liste de dix choses gratuites qui te font du bien.",
        "Écoute une émission sur un sujet nouveau pour toi.",
        "Remercie-toi pour un effort récent.",
        "Écris une inquiétude sur un papier, puis jette-le.",
        "Fais rire un enfant.",
        "Montre une photo de famille et raconte son histoire.",
        "Compose un petit bouquet avec ce que tu trouves dehors.",
        "Lance une conversation dans une file d'attente.",
        "Essaie un geste écologique nouveau aujourd'hui.",
        "Choisis un mot pour ta journée et garde-le en tête.",
        "Envoie à quelqu'un la photo d'un souvenir commun, avec un mot.",
        "Prépare une tisane et bois-la sans rien faire d'autre.",
        "Renoue avec un sport ou une activité que tu as laissé tomber.",
        "Parle à quelqu'un de ton rêve le plus fou.",
        "Joue d'un instrument, même mal.",
        "Apprends une recette japonaise simple.",
        "Écris la date d'aujourd'hui et une phrase que tu veux retenir.",
        "Remercie quelqu'un par écrit, à la main.",
        "Donne un coup de main à quelqu'un qui déménage ou bricole.",
        "Mets tes chaussures préférées sans occasion particulière.",
        "Envoie un message à quelqu'un qui t'a fait du bien sans le savoir.",
        "Demande à quelqu'un comment tu pourrais l'aider.",
        "Regarde un vieil album photo.",
        "Cuisine une recette de ta famille.",
        "Pose ton regard sur un arbre pendant une minute.",
        "Respire dehors cinq minutes en te levant.",
        "Laisse quelqu'un d'autre choisir le film ou la musique.",
        "Prête un objet à un voisin.",
        "Écris trois rêves pour l'année qui vient.",
        "Dis à un enfant ce que tu admires chez lui ou chez elle.",
        "Prends un moment de tendresse avec un animal.",
        "Partage ce que tu sais sur un sujet qui te passionne.",
        "Quand on te fait attendre, garde le sourire.",
        "Accueille une critique sans te défendre.",
        "Note une idée de cadeau pour quelqu'un, pour plus tard.",
        "Écris ce que tu dirais à la personne que tu étais il y a dix ans.",
        "Demande à quelqu'un quel est son rêve.",
        "Écoute la musique d'un pays lointain en préparant le dîner.",
        "Termine une petite tâche que tu traînes.",
        "Raconte une anecdote de ta journée à quelqu'un.",
        "Envoie un « merci pour ce moment » à quelqu'un.",
        "Change une petite habitude, juste pour aujourd'hui.",
        "Appelle par son prénom la personne qui te sert.",
        "Fais quelque chose de nouveau, même minuscule.",
        "Laisse ta place dans la file à quelqu'un de pressé.",
        "Garde le silence cinq minutes et observe.",
        "Imprime une photo et offre-la.",
        "Organise un apéro ou un goûter improvisé.",
        "Repense à un désaccord et cherche ce que l'autre ressentait.",
        "Envoie un message de bonne nuit à quelqu'un.",
        "Partage un repas avec une personne d'une autre génération.",
        "Apprends le nom d'une fleur ou d'un arbre de ton quartier.",
        "Fais un compliment sur le style de quelqu'un.",
        "Fais la liste de ce qui t'apaise, et garde-la.",
        "Parle avec quelqu'un sans regarder ton téléphone une seule fois.",
        "Dis à quelqu'un que tu es content ou contente de l'avoir dans ta vie.",
        "Supprime cent photos inutiles de ton téléphone.",
        "Demande à quelqu'un sa chanson préférée, et écoute-la.",
        "Envoie une lettre écrite à la main.",
        "Prends un bain ou une douche sans te presser.",
        "Prépare un repas à emporter pour quelqu'un.",
        "Écris ce que tu as aimé dans ta journée d'hier.",
        "Remercie la personne qui distribue ton courrier.",
        "Va te coucher trente minutes plus tôt.",
        "Fais la liste de cinq personnes que tu pourrais aider.",
        "Raconte à quelqu'un une histoire de ta famille.",
        "Écris les trois valeurs qui comptent le plus pour toi.",
        "Propose de garder un enfant ou un animal pour rendre service.",
        "Apprends à dire « je t'aime » dans une autre langue.",
        "Ose un compliment à quelqu'un qui t'intimide.",
        "Fête quelque chose de minuscule.",
        "Cherche des nouvelles de quelqu'un perdu de vue depuis des années.",
        "Va à pied là où tu vas d'habitude en voiture ou en transport.",
        "Retiens le prénom de chaque personne rencontrée aujourd'hui.",
        "Remercie l'équipe en cuisine, au restaurant ou à la cantine.",
    ]

    /// Les défis de remplacement, proposés quand le défi du jour n'est « Pas
    /// applicable ». Ils doivent être faisables par tout le monde, partout :
    /// seul, sans travail, sans transport, sans enfant ni animal.
    static let replacements: [String] = [
        "Envoie un message à quelqu'un pour lui dire pourquoi tu l'apprécies.",
        "Fais un compliment sincère à la prochaine personne à qui tu parles.",
        "Souris à trois personnes aujourd'hui.",
        "Écris trois choses pour lesquelles tu es reconnaissant aujourd'hui.",
        "Prends des nouvelles de quelqu'un qui traverse un moment difficile.",
        "Remercie quelqu'un pour un service qu'il t'a rendu, même petit.",
        "Écoute quelqu'un jusqu'au bout sans l'interrompre.",
        "Envoie une photo qui te fait penser à quelqu'un, à cette personne.",
        "Pose une question à quelqu'un sur ce qui le passionne.",
        "Dis « merci » en regardant la personne dans les yeux.",
        "Écris un mot gentil et laisse-le là où quelqu'un le trouvera.",
        "Partage un souvenir heureux avec quelqu'un qui y était.",
        "Demande à quelqu'un comment il va, et attends vraiment la réponse.",
        "Pardonne une petite chose à quelqu'un, sans le lui dire.",
        "Félicite quelqu'un pour une chose qu'il a réussie récemment.",
        "Envoie un message vocal plutôt qu'un texte à quelqu'un que tu aimes.",
        "Recommande à quelqu'un un livre, un film ou une chanson qui t'a touché.",
        "Dis à quelqu'un ce qu'il t'a appris, même sans le savoir.",
        "Prends cinq minutes pour respirer calmement, sans écran.",
        "Écris à quelqu'un que tu n'oses plus contacter depuis longtemps.",
        "Remercie quelqu'un qu'on oublie souvent de remercier.",
        "Réponds avec soin à un message auquel tu n'as pas encore répondu.",
        "Dis à quelqu'un que tu es fier ou fière de lui ou d'elle.",
        "Offre ton aide à quelqu'un pour une petite chose, sans attendre qu'on te la demande.",
        "Note le prénom de quelqu'un que tu croises souvent, et utilise-le.",
        "Envoie un message d'encouragement à quelqu'un qui prépare quelque chose.",
        "Dis à quelqu'un une qualité que tu vois chez lui ou chez elle.",
        "Raconte à quelqu'un une chose qui t'a fait du bien aujourd'hui.",
        "Fais une chose gentille pour toi-même, sans culpabiliser.",
        "Dis bonjour en premier à quelqu'un que tu ne connais pas.",
    ]

    static func seasonal(_ season: Season) -> [String] {
        switch season {
        case .spring: spring
        case .summer: summer
        case .autumn: autumn
        case .winter: winter
        }
    }

    private static let spring: [String] = [
        "Offre une fleur à quelqu'un qui ne s'y attend pas.",
        "Va voir un arbre en fleurs et prends le temps de le regarder.",
        "Pique-nique avec quelqu'un, même sur un balcon.",
        "Sème des graines de fleurs ou d'herbes aromatiques.",
        "Ouvre grand les fenêtres et fais le ménage de printemps d'un placard.",
        "Écoute les oiseaux le matin pendant deux minutes.",
        "Prends une fleur en photo et envoie-la à quelqu'un.",
        "Marche sous une pluie de printemps.",
        "Offre un bouquet de saison.",
        "Écris trois envies pour les beaux jours.",
        "Promène-toi dans un parc et repère les premières feuilles.",
        "Mange dehors pour la première fois de l'année.",
        "Donne les vêtements d'hiver que tu ne mettras plus.",
        "Organise un hanami : un moment avec des proches sous un arbre en fleurs.",
        "Fais du vélo, juste pour le plaisir.",
        "Range ton balcon ou ton rebord de fenêtre et ajoute une plante.",
        "Envoie une carte de printemps à quelqu'un.",
        "Écris un haïku sur une fleur.",
        "Cueille quelques fleurs sauvages et fais-en un petit bouquet.",
        "Plante quelque chose avec un enfant.",
        "Bois ton café ou ton thé à la fenêtre ouverte.",
        "Remplace une habitude d'hiver par une habitude de printemps.",
        "Observe un arbre en bourgeons, et reviens le voir dans une semaine.",
        "Profite des jours plus longs : invite quelqu'un à marcher en fin de journée.",
    ]

    private static let summer: [String] = [
        "Offre une glace à quelqu'un.",
        "Regarde le soleil se lever.",
        "Fais une sieste à l'ombre d'un arbre.",
        "Envoie une carte postale d'été, même si tu ne pars pas.",
        "Organise un pique-nique improvisé.",
        "Arrose les plantes d'un voisin absent.",
        "Baigne-toi dans une rivière, un lac, la mer ou une piscine.",
        "Prépare une citronnade maison et partage-la.",
        "Dîne dehors avec quelqu'un.",
        "Marche pieds nus dans l'herbe ou le sable.",
        "Lis un livre en plein air.",
        "Cherche une étoile filante dans le ciel d'été.",
        "Joue à un jeu de plein air : pétanque, frisbee ou ballon.",
        "Apporte de l'eau fraîche à quelqu'un qui travaille dehors.",
        "Va au marché et parle avec quelqu'un qui y vend ses produits.",
        "Écris un haïku sur la chaleur de l'été.",
        "Fais une balade à vélo au coucher du soleil.",
        "Prends des nouvelles d'une personne âgée pendant les fortes chaleurs.",
        "Ramasse des déchets sur une plage ou dans un parc.",
        "Invite quelqu'un à un repas d'été.",
        "Écoute les cigales ou les grillons un soir.",
        "Cueille des fruits et partage-les.",
        "Laisse une bouteille d'eau fraîche pour la personne qui te livre.",
        "Raconte ton plus beau souvenir de vacances à quelqu'un.",
    ]

    private static let autumn: [String] = [
        "Ramasse les plus belles feuilles et fais-en un petit tableau.",
        "Prépare une soupe et partage-la.",
        "Envoie une photo des couleurs d'automne à quelqu'un.",
        "Promène-toi en forêt pour voir les feuilles rouges.",
        "Prépare un thé épicé et offre-le à quelqu'un.",
        "Achète des pommes ou des châtaignes à un producteur.",
        "Allume une bougie et passe une soirée sans écran.",
        "Fais un gâteau aux pommes et offre une part.",
        "Range un placard pour faire de la place aux affaires d'hiver.",
        "Écris un haïku sur une feuille qui tombe.",
        "Invite quelqu'un à partager les fruits de saison.",
        "Ramasse les feuilles mortes devant chez un voisin.",
        "Lis un livre sous un plaid pendant une heure entière.",
        "Donne des vêtements chauds à une association.",
        "Écoute la pluie tomber pendant cinq minutes.",
        "Prends des nouvelles d'un proche avant l'arrivée de l'hiver.",
        "Cuisine une courge d'une façon nouvelle.",
        "Prépare une liste de films pour les soirées d'automne et partage-la.",
        "Marche dans les feuilles mortes en les faisant craquer.",
        "Fais un bocal de compote ou de confiture et offre-le.",
        "Note trois choses que cette année t'a apprises jusqu'ici.",
        "Remercie une personne qui enseigne.",
        "Regarde la lumière dorée de fin d'après-midi pendant quelques minutes.",
        "Organise un goûter avec un chocolat chaud.",
    ]

    private static let winter: [String] = [
        "Prépare un chocolat chaud pour quelqu'un.",
        "Écris tes vœux à la main à une personne qui compte.",
        "Donne une couverture ou un manteau à une association.",
        "Appelle une personne qui risque de se sentir seule pendant les fêtes.",
        "Fabrique un petit cadeau toi-même.",
        "Allume une bougie et repense aux beaux moments de l'année.",
        "Fais un bonhomme de neige, ou dessines-en un si la neige manque.",
        "Offre une boisson chaude à quelqu'un qui travaille dehors.",
        "Écris trois souhaits pour l'année qui vient.",
        "Prépare un plat mijoté et invite quelqu'un à le partager.",
        "Prends des nouvelles d'un voisin âgé quand il fait froid.",
        "Envoie une carte de vœux à quelqu'un perdu de vue.",
        "Fais une balade dans le froid, bien couvert, et respire.",
        "Écris un haïku sur la neige ou le froid.",
        "Organise une soirée jeux de société au chaud.",
        "Trie tes jouets ou tes livres et donne-les à une association.",
        "Remercie quelqu'un pour ce que cette personne t'a apporté cette année.",
        "Prépare des biscuits et offre-les à tes voisins.",
        "Regarde la neige ou le givre pendant quelques minutes.",
        "Écris une lettre à toi-même pour le printemps prochain.",
        "Lis un conte à quelqu'un.",
        "Dépose quelques graines pour les oiseaux.",
        "Prends un bain chaud sans téléphone.",
        "Pour la nuit la plus longue de l'année, appelle quelqu'un que tu aimes.",
    ]

    /// Les défis retirés à distance (voir `Community`). Un défi retiré est
    /// remplacé par le défi général suivant.
    static var disabled: Set<String> {
        get { Set(UserDefaults.standard.stringArray(forKey: "challenges.disabled") ?? []) }
        set { UserDefaults.standard.set(Array(newValue).sorted(), forKey: "challenges.disabled") }
    }

    /// Le défi du jour : celui du calendrier publié par les auteurs s'il y en
    /// a un, sinon celui des listes intégrées.
    static func forDay(_ date: Date, calendar: Calendar = .gregorian) -> String {
        ChallengeCalendar.day(date, calendar: calendar)?.fr ?? builtIn(forDay: date, calendar: calendar)
    }

    /// Le défi des listes intégrées : la solution de secours, et la base du
    /// premier calendrier des auteurs (voir docs/backend.md).
    static func builtIn(forDay date: Date, calendar: Calendar = .gregorian) -> String {
        let disabled = self.disabled
        let day = calendar.startOfDay(for: date)
        let seasonStart = Season.start(of: day, calendar: calendar)
        let dayInSeason = calendar.dateComponents([.day], from: seasonStart, to: day).day ?? 0

        // Un jour sur quatre : un défi de saison, jamais deux fois dans la même saison.
        if dayInSeason % 4 == 0 {
            let pool = seasonal(Season(date: day, calendar: calendar))
            let year = calendar.component(.year, from: seasonStart)
            let candidate = pool[(dayInSeason / 4 + year * 7) % pool.count]
            if !disabled.contains(candidate) { return candidate }
        }

        let reference = calendar.date(from: DateComponents(year: 2026, month: 1, day: 1))!
        let days = calendar.dateComponents([.day], from: reference, to: day).day ?? 0
        let index = ((days % order.count) + order.count) % order.count
        for step in 0..<order.count {
            let candidate = general[order[(index + step) % order.count]]
            if !disabled.contains(candidate) { return candidate }
        }
        return general[order[index]]
    }

    /// Le défi de remplacement de ce jour, le même pour tout le monde.
    static func replacement(forDay date: Date, calendar: Calendar = .gregorian) -> String {
        ChallengeCalendar.day(date, calendar: calendar)?.replacementFr
            ?? builtInReplacement(forDay: date, calendar: calendar)
    }

    static func builtInReplacement(forDay date: Date, calendar: Calendar = .gregorian) -> String {
        let disabled = self.disabled
        let day = calendar.startOfDay(for: date)
        let reference = calendar.date(from: DateComponents(year: 2026, month: 1, day: 1))!
        let days = calendar.dateComponents([.day], from: reference, to: day).day ?? 0
        let index = ((days % replacements.count) + replacements.count) % replacements.count
        for step in 0..<replacements.count {
            let candidate = replacements[(index + step) % replacements.count]
            if !disabled.contains(candidate) { return candidate }
        }
        return replacements[index]
    }

    /// Le jour (au format `Community.dayKey`) où le défi a été déclaré « Pas
    /// applicable » : ce jour-là, c'est le défi de remplacement qui compte.
    static let replacedDayKey = "challenges.replacedDay"

    static func isReplaced(on date: Date, calendar: Calendar = .gregorian) -> Bool {
        UserDefaults.standard.string(forKey: replacedDayKey) == Community.dayKey(date, calendar: calendar)
    }

    /// Le défi que l'utilisateur a vraiment ce jour-là : celui du jour, ou son
    /// remplaçant s'il l'a déclaré « Pas applicable ».
    static func current(forDay date: Date, calendar: Calendar = .gregorian) -> String {
        isReplaced(on: date, calendar: calendar)
            ? replacement(forDay: date, calendar: calendar)
            : forDay(date, calendar: calendar)
    }

    private static let order: [Int] = {
        var rng = SeededGenerator(seed: 0xE55A_1E2)
        return Array(general.indices).shuffled(using: &rng)
    }()
}
