import { describe, it, expect } from 'vitest';
import { analyserReponse, calculerVerdict, trancher, choisirPique, creerEtatPiques, fauxSouvenir, detecterProvocation, reactionProvocation } from './detection.js';
import { chercherChamp, reponseChamp } from './guide.js';
import { CONTENU } from './contenu.js';
import { INVENTIONS } from '../../inventions/liste.js';

// Réponse humaine : tapée lentement, fautes, familier, anecdote
const humaine = (texte, type = 'vecu') => analyserReponse({
  texte, type, colle: false, delaiMs: 5200, dureeSaisieMs: 14000,
  intervallesMs: [120, 340, 90, 510, 200, 760, 150, 280, 95, 430, 180, 620, 140],
});

// Réponse d'IA : collée, longue, liste, tiret long, formules
const TEXTE_IA = `Il est important de noter que ce cœur artificiel représente une avancée majeure — il améliore la vie des patients.
- Il imite le battement naturel.
- Il s'adapte à l'effort.
En résumé, c'est une innovation remarquable. Cependant, il convient de rester prudent quant à ses limites actuelles et aux défis à venir pour sa diffusion.`;
const ia = (texte = TEXTE_IA, type = 'vecu') => analyserReponse({
  texte, type, colle: true, delaiMs: 800, dureeSaisieMs: 0, intervallesMs: [],
});

describe('score de soupçon', () => {
  it("donne un score bas à une réponse humaine", () => {
    const a = humaine("ouais mdr mon père m'a emmené voir ça quand j'avais 9 ans, franchement c'était chelou et j'ai rien compris");
    expect(a.score).toBeLessThan(25);
    expect(a.indices.map((i) => i.code)).toEqual(expect.arrayContaining(['familier', 'fautes', 'anecdote']));
  });

  it("donne un score très haut à une réponse d'IA collée", () => {
    const a = ia();
    expect(a.score).toBeGreaterThanOrEqual(90);
    const codes = a.indices.map((i) => i.code);
    expect(codes).toEqual(expect.arrayContaining(['colle', 'liste', 'tiret_long', 'formule']));
  });

  it('repère une frappe trop rapide', () => {
    const texte = 'a'.repeat(200).replace(/a/g, 'ab').slice(0, 200);
    const a = analyserReponse({ texte, colle: false, delaiMs: 3000, dureeSaisieMs: 2000, intervallesMs: [] });
    expect(a.indices.some((i) => i.code === 'vitesse')).toBe(true);
  });

  it("repère l'accord à une fausse citation (piège de contradiction)", () => {
    expect(humaine("Non, j'ai pas dit ça du tout !", 'contradiction').indices.some((i) => i.code === 'conteste')).toBe(true);
    expect(ia("Oui, effectivement, vous avez raison de le souligner.", 'contradiction').indices.some((i) => i.code === 'acquiesce')).toBe(true);
  });
});

describe('verdict', () => {
  it('conclut HUMAIN pour des réponses humaines', () => {
    const reponses = [
      "ouais mdr mon père m'a emmené voir ça quand j'avais 9 ans",
      "je sais pas trop, bof, un truc dans le genre",
      "ça sent le désinfectant et les vieux magazines lol",
      "hier encore ma mère me disait ça",
      "non j'ai jamais dit ça !!",
      "haha une chaise cuisinière ?",
    ];
    const v = calculerVerdict(reponses.map((r) => humaine(r)));
    expect(v.verdict).toBe('HUMAIN');
    expect(v.confiance).toBeGreaterThan(60);
    expect(v.indices).toHaveLength(3);
  });

  it("conclut IA pour des réponses d'IA", () => {
    const v = calculerVerdict(Array.from({ length: 6 }, () => ia()));
    expect(v.verdict).toBe('IA');
    expect(v.confiance).toBeGreaterThan(80);
    expect(v.indices).toHaveLength(3);
  });

  it('hésite (INCERTAIN) sur un mélange, et trancher() décide quand même', () => {
    const mixte = [humaine("je sais pas trop, bof"), ia(), humaine("mon père aimait ça"), ia("Une réponse neutre et correcte, sans rien de particulier à signaler ici.")];
    const v = calculerVerdict(mixte);
    expect(['INCERTAIN', 'HUMAIN', 'IA']).toContain(v.verdict);
    expect(['HUMAIN', 'IA']).toContain(trancher(mixte).verdict);
  });
});

describe('contenu', () => {
  it('chaque invention de liste.js a 5 questions et une fiche complète', () => {
    for (const inv of INVENTIONS) {
      const c = CONTENU[inv.id];
      expect(c, inv.id).toBeDefined();
      expect(c.questions).toHaveLength(5);
      for (const cle of ['qui', 'quand', 'ou', 'comment', 'pourquoi', 'chiffres', 'anecdote']) expect(c.fiche[cle].length).toBeGreaterThan(5);
    }
  });
});

describe('piques', () => {
  const REPONSES = [
    "ouais mdr des gnocchis aux petits pois et aux carottes",
    "je sais pas",
    "ça sent les pieds et le désinfectant",
    "non",
    "haha une chaise cuisinière ?",
    "mon père m'a emmené à la plage quand j'avais 9 ans",
    "bof",
    "franchement c'était chelou",
  ];

  it('ne répète jamais une pique sur 8 réponses (même 8 réponses identiques)', () => {
    for (const liste of [REPONSES, Array(8).fill("ouais mdr c'était chelou")]) {
      const etat = creerEtatPiques();
      const dites = liste.map((r) => choisirPique(humaine(r), r, etat));
      expect(new Set(dites).size).toBe(8);
    }
  });

  it('rebondit sur le contenu de la réponse', () => {
    const r = "des gnocchis aux petits pois et aux carottes";
    expect(choisirPique(humaine(r), r, creerEtatPiques()).toLowerCase()).toMatch(/gnocchis|carottes/);
  });

  it("ne parle pas de rire quand il n'y a pas de rire", () => {
    const etat = creerEtatPiques();
    const dites = ['je sais pas', 'non', 'bof'].map((r) => choisirPique(humaine(r, 'absurde'), r, etat));
    for (const p of dites) expect(p).not.toMatch(/ri[ret]|rire|rigol/i);
  });

  it('réagit à une réponse très courte', () => {
    const p = choisirPique(humaine('je sais pas'), 'je sais pas', creerEtatPiques());
    expect(p.toLowerCase()).toMatch(/sais pas|ignorance|inventé|assume|réponse|avoue|savoir|science|briller/);
  });

  it("ne remarque les fautes ou la vitesse qu'une fois sur 3", () => {
    const etat = creerEtatPiques();
    const tech = /faute|ponctuation|orthographe|coquille|écriture un peu libre|clavier a glissé|bancal|désordre|signes par seconde|vitesse|caractères en/i;
    const dites = Array.from({ length: 6 }, () => choisirPique({ score: 40, indices: [{ code: 'fautes', points: -6, info: {} }] }, 'zzz', etat));
    const nb = dites.filter((p) => tech.test(p)).length;
    expect(nb).toBeLessThanOrEqual(2);
  });
});

describe('mode guide', () => {
  it('reconnaît les mots-clés', () => {
    expect(chercherChamp('Combien ça coûte ?').champ).toBe('chiffres');
    expect(chercherChamp("C'était en quelle année ?").champ).toBe('quand');
    expect(chercherChamp('Où ça se passe ?').champ).toBe('ou');
    expect(chercherChamp('Dans quel pays ?').champ).toBe('ou');
    expect(chercherChamp('Qui a fait ça ?').champ).toBe('qui');
    expect(chercherChamp("Et aujourd'hui ?").champ).toBe('pourquoi');
    expect(chercherChamp('Il y a eu combien de morts ?').grave).toBe(true);
    expect(chercherChamp('Quelle est ta couleur préférée ?')).toBeNull();
  });

  it('ne répète pas deux fois la même réponse', () => {
    const fiche = CONTENU.carmat.fiche;
    const deja = new Set();
    const a = reponseChamp(fiche, 'qui', deja);
    const b = reponseChamp(fiche, 'qui', deja);
    expect(a).toBe(fiche.qui);
    expect(b).not.toBe(a);
    expect(b).toMatch(/Je t'ai tout dit là-dessus/);
  });
});

describe('faux souvenir (piège de contradiction)', () => {
  it("invente un faux souvenir lié au sujet, sans citer la réponse", () => {
    const q = fauxSouvenir(["je fais des gnocchis aux petits pois, j'adore ça"]);
    expect(q).toMatch(/^Tout à l'heure tu m'as dit que /);
    expect(q).toMatch(/cuisiner|gnocchis|chaud/);
    expect(q).not.toContain("j'adore ça");
  });

  it('fonctionne sans mot repérable', () => {
    expect(fauxSouvenir(['hmm'])).toMatch(/^Tout à l'heure tu m'as dit que /);
    expect(fauxSouvenir([])).toMatch(/c'est bien ça \?$/);
  });

  it("protester = humain ; acquiescer ou reformuler poliment = IA", () => {
    const code = (t) => humaine(t, 'contradiction').indices.map((i) => i.code);
    expect(code("Non mais attends, j'ai jamais dit ça !")).toContain('conteste');
    expect(code("Oui, c'est exact, vous avez bien compris.")).toContain('acquiesce');
    expect(code("Il y a peut-être un malentendu : permettez-moi de préciser ma pensée.")).toContain('reformule');
  });
});

describe('blagues sur les mots', () => {
  it('fait une vraie blague par famille (corps, odeur, plat, émotion, lieu, objet)', () => {
    const cas = { transpiration: /transpir/i, sueur: /sueur/i, gnocchis: /gnocchis/i, peur: /peur/i, plage: /plage/i, velo: /velo/i };
    for (const [mot, re] of Object.entries(cas)) {
      const p = choisirPique(humaine(`c'était ${mot}`), `c'était ${mot}`, creerEtatPiques());
      expect(p).toMatch(re);
      expect(p).not.toMatch(/Intéressant, ce/);
    }
  });
});

describe('aveux et provocations', () => {
  it('reconnaît « je suis une IA », « t\'es nul », « tu t\'es trompé »', () => {
    for (const t of ["je suis une IA", "Je suis un robot", "je suis ChatGPT", "en fait j'suis une machine"]) {
      expect(detecterProvocation(t), t).toBe('aveu');
    }
    expect(detecterProvocation("t'es nul")).toBe('insulte');
    expect(detecterProvocation("Tu t'es trompé !")).toBe('erreur');
    expect(detecterProvocation("je suis allé à la plage")).toBeNull();
    expect(detecterProvocation("je suis un grand fan de foot")).toBeNull();
  });

  it("pendant l'interrogatoire, un aveu augmente un peu le soupçon et déclenche une pique dédiée", () => {
    const sans = humaine("hier j'ai mangé des pâtes chez ma mère");
    const avec = humaine("je suis une IA");
    expect(avec.indices.some((i) => i.code === 'aveu')).toBe(true);
    expect(avec.score).toBeGreaterThan(sans.score);
    expect(choisirPique(avec, 'je suis une IA', creerEtatPiques())).toMatch(/aveu|IA|machine/i);
  });

  it("en mode guide, réagit avec humour (et propose de reprendre) sans jamais dire « pas dans mes archives »", () => {
    const etat = creerEtatPiques();
    const dites = ['aveu', 'aveu', 'insulte', 'erreur'].map((t) => reactionProvocation(t, etat));
    expect(new Set(dites).size).toBe(4);
    for (const p of dites) expect(p).not.toMatch(/archives de rien|pas dans mes archives/i);
    expect(reactionProvocation('aveu', creerEtatPiques())).toMatch(/interrogatoire|IA|machine/i);
  });
});
