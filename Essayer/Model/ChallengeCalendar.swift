import Foundation

/// Un jour du calendrier publié par les auteurs : le défi et son remplaçant,
/// en français (l'identifiant du défi) et en anglais.
struct PublishedDay: Codable, Hashable {
    var fr: String
    var en: String
    var replacementFr: String?
    var replacementEn: String?
}

/// Le calendrier des défis publié dans CloudKit (voir docs/backend.md),
/// gardé sur l'iPhone pour marcher hors ligne. Un jour qui n'y figure pas
/// prend le défi des listes intégrées (`Challenges`).
enum ChallengeCalendar {
    private static let daysKey = "calendar.days.v1"
    private static let translationsKey = "calendar.translations.v1"

    /// Les jours publiés, par clé « 2026-12-24 ». Lus une fois sur le disque,
    /// puis gardés en mémoire : l'écran les consulte à chaque affichage. Le
    /// verrou protège des lectures (notifications) pendant une mise à jour.
    static var days: [String: PublishedDay] {
        get {
            lock.withLock {
                if let cachedDays { return cachedDays }
                let saved = decode([String: PublishedDay].self, forKey: daysKey) ?? [:]
                cachedDays = saved
                return saved
            }
        }
        set {
            lock.withLock {
                cachedDays = newValue
                encode(newValue, forKey: daysKey)
            }
        }
    }

    /// Les traductions anglaises des défis publiés. Elles sont gardées pour
    /// toujours : l'historique des essais en a besoin.
    static var translations: [String: String] {
        get {
            lock.withLock {
                if let cachedTranslations { return cachedTranslations }
                let saved = decode([String: String].self, forKey: translationsKey) ?? [:]
                cachedTranslations = saved
                return saved
            }
        }
        set {
            lock.withLock {
                cachedTranslations = newValue
                encode(newValue, forKey: translationsKey)
            }
        }
    }

    private static let lock = NSLock()
    private static var cachedDays: [String: PublishedDay]?
    private static var cachedTranslations: [String: String]?

    /// Le calendrier a déjà servi sur cet iPhone.
    static var isActive: Bool { !days.isEmpty }

    /// Change quand le calendrier change : sert à redessiner l'écran.
    static var stamp: Int { days.hashValue }

    static func day(_ date: Date, calendar: Calendar = .gregorian) -> PublishedDay? {
        days[Community.dayKey(date, calendar: calendar)]
    }

    /// Télécharge les jours publiés et oublie ceux qui sont passés.
    static func refresh() async {
        guard let fresh = await Community.publishedDays() else { return }
        let oldest = Community.dayKey(Date.now.addingTimeInterval(-2 * 24 * 3600))
        var merged = days.filter { $0.key >= oldest }
        merged.merge(fresh) { _, new in new }
        days = merged

        var known = translations
        for day in fresh.values {
            known[day.fr] = day.en
            if let french = day.replacementFr, let english = day.replacementEn { known[french] = english }
        }
        translations = known
    }

    private static func decode<T: Decodable>(_ type: T.Type, forKey key: String) -> T? {
        guard let data = UserDefaults.standard.data(forKey: key) else { return nil }
        return try? JSONDecoder().decode(type, from: data)
    }

    private static func encode<T: Encodable>(_ value: T, forKey key: String) {
        guard let data = try? JSONEncoder().encode(value) else { return }
        UserDefaults.standard.set(data, forKey: key)
    }
}
