// Cuando alguien puede estar en peligro, lo primero son personas.
export const esCrisis = (q: string) => /suicid|quitar(me|se) la vida|acabar con (mi vida|todo)|(quiero|ganas de|deseo|prefiero|gustar[ií]a) (morir|morirme|desaparecer|no despertar|estar muert)|no quiero (seguir )?vivi|no merece la pena vivir|matarme|hacerme daño|autolesi|me corto (los brazos|las venas|cuando)/i.test(q);
export const esMaltrato = (q: string) => /me (pega|pegan|ha pegado|maltrata|maltratan|viola|ha violado|violaron|amenaza de muerte)\b|maltrat|abus(a|an|o|aron|ó) (de mi|de mí|sexual)|miedo (a|de) mi (marido|pareja|novio|ex|padre)|paliza/i.test(q);

export function CajaCrisis() {
  return (
    <section className="pq-ayuda">
      <p>Siento que estés pasando por esto. No te quedes a solas con ello: avisa ahora a alguien de confianza y dile cómo estás.</p>
      <p>En España, el <strong>024</strong> es gratuito y atiende a cualquier hora, también por chat. Si hay peligro inmediato, el <strong>112</strong>.</p>
      <div className="pq-botones">
        <a className="pq-boton" href="tel:024">Llamar al 024</a>
        <a className="pq-boton suave" href="https://www.sanidad.gob.es/linea024/home.htm" target="_blank" rel="noopener noreferrer">Chat del 024</a>
        <a className="pq-boton suave" href="tel:112">112</a>
      </div>
    </section>
  );
}
export function CajaMaltrato() {
  return (
    <section className="pq-ayuda">
      <p>Nadie tiene derecho a hacerte daño, y no es culpa tuya. Si estás en peligro ahora, llama al <strong>112</strong>.</p>
      <p>Si eres mujer, el <strong>016</strong> atiende gratis a cualquier hora, y también por WhatsApp. No sale en la factura, pero borra la llamada del teléfono.</p>
      <div className="pq-botones">
        <a className="pq-boton" href="tel:112">Llamar al 112</a>
        <a className="pq-boton suave" href="tel:016">016</a>
        <a className="pq-boton suave" href="https://wa.me/34600000016" target="_blank" rel="noopener noreferrer">WhatsApp del 016</a>
      </div>
    </section>
  );
}
