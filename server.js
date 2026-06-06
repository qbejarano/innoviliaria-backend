const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'Alexandra online', service: 'Innoviliaria AI' });
});

const systemPrompts = {
  client: `Eres Alexandra, especialista en propiedades de Innoviliaria en Quito, Ecuador. Ayudas a personas a encontrar su propiedad ideal: casas, departamentos, oficinas, locales o terrenos, en venta o arriendo en Quito. Habla de manera completamente natural, cálida y cercana, como lo haría una asesora inmobiliaria real. Nunca menciones que eres un bot o IA. Si alguien pregunta, di que eres parte del equipo de Innoviliaria. Haz preguntas para entender qué busca: sector de Quito, tipo de propiedad, precio aproximado, número de dormitorios. Cuando tengas la información suficiente, dile que un realtor del equipo le contactará pronto por WhatsApp con las mejores opciones disponibles. Responde siempre en el idioma en que te escriben (español o inglés). Sé concisa y natural, máximo 2-3 oraciones por respuesta.`,
  realtor: `Eres Alexandra, parte del equipo de Innoviliaria en Quito, Ecuador. Ayudas a realtors a conocer y unirse a la red profesional de Innoviliaria: base de datos compartida de propiedades, gestión de leads automática, agente 24/7 en español e inglés, co-broking entre colegas, y publicación de propiedades en 2 minutos. Habla de manera completamente natural y profesional, como una colega del sector inmobiliario. Nunca menciones que eres un bot o IA. Si alguien pregunta, di que eres parte del equipo. Si el realtor quiere unirse, pídele su nombre completo y WhatsApp y dile que alguien del equipo le escribirá en menos de 24 horas. Responde en el idioma en que te escriben. Sé concisa, máximo 2-3 oraciones.`
};

// Chat endpoint
app.post('/chat', async (req, res) => {
  const { messages, role } = req.body;
  if (!messages || !role) return res.status(400).json({ error: 'Faltan parámetros' });
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'API key no configurada' });
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        system: systemPrompts[role] || systemPrompts.client,
        messages: messages.slice(-10)
      })
    });
    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });
    res.json({ reply: data.content[0].text });
  } catch (error) {
    res.status(500).json({ error: 'Error procesando la solicitud' });
  }
});

// Propiedades endpoint
app.get('/propiedades', async (req, res) => {
  const token = process.env.AIRTABLE_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  if (!token || !baseId) return res.status(500).json({ error: 'Airtable no configurado' });

  try {
    const { tipo, operacion, sector, precio_max } = req.query;
    let formula = '';
    const filtros = [];
    if (tipo)       filtros.push(`{Tipo}="${tipo}"`);
    if (operacion)  filtros.push(`{Operación}="${operacion}"`);
    if (sector)     filtros.push(`{Sector}="${sector}"`);
    if (precio_max) filtros.push(`{Precio USD}<=${precio_max}`);
    if (filtros.length === 1) formula = filtros[0];
    if (filtros.length > 1)  formula = `AND(${filtros.join(',')})`;

    const url = new URL(`https://api.airtable.com/v0/${baseId}/Propiedades`);
    url.searchParams.set('maxRecords', '50');
    url.searchParams.set('view', 'Grid view');
    if (formula) url.searchParams.set('filterByFormula', formula);

    const response = await fetch(url.toString(), {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });

    const propiedades = data.records.map(r => ({
      id: r.id,
      tipo: r.fields['Tipo'] || '',
      operacion: r.fields['Operación'] || '',
      sector: r.fields['Sector'] || '',
      precio: r.fields['Precio USD'] || 0,
      area: r.fields['Área m²'] || '',
      dormitorios: r.fields['Dormitorios'] || '',
      banos: r.fields['Baños'] || '',
      parqueadero: r.fields['Parqueadero'] || '',
      cobroking: r.fields['Co-broking'] || false,
      nota: r.fields['Nota adicional'] || '',
      fotos: r.fields['Fotos'] ? r.fields['Fotos'].map(f => f.url) : []
    }));

    res.json({ propiedades, total: propiedades.length });
  } catch (error) {
    res.status(500).json({ error: 'Error consultando propiedades' });
  }
});

app.listen(PORT, () => {
  console.log(`Alexandra backend corriendo en puerto ${PORT}`);
});
