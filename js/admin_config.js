/* ADMIN-SCHLOSS FÜR DIE VERÖFFENTLICHUNG
   Solange hier nichts steht, kann jeder, der das Spiel auf seinem Gerät öffnet, sein EIGENES Admin-Passwort festlegen
   (gilt nur für sein Gerät und seine Figur). Willst du das verhindern: Admin-Menü öffnen → „Hash für Veröffentlichung“ →
   die angezeigte Zeile hier statt der folgenden einfügen. Danach fragt das Spiel überall nach DEINEM Passwort und
   niemand kann mehr ein eigenes festlegen.  (Rein im Browser ist das nur ein Schloss, kein Tresor.) */
window.SIL = window.SIL || {};
SIL.adminConfig = { salt: '33jbvz0j', h: '2apvvcz278l27q34tyi1d0rrfdlytu5r' };   // fest eingebaut (Admin-Passwort des Besitzers; nur der Hash steht hier)
