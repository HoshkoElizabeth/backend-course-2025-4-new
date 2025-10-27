import { Command } from 'commander';
import fs from 'fs/promises';
import http from 'http';
import { XMLBuilder } from 'fast-xml-parser';

const program = new Command();


program
  .requiredOption('-i, --input <path>', 'шлях до JSON файлу')
  .requiredOption('-h, --host <host>', 'адреса сервера')
  .option('-p, --port <port>', 'порт сервера', '3000');

program.parse(process.argv);
const options = program.opts();


import fsSync from 'fs';
if (!fsSync.existsSync(options.input)) {
  console.error(`Помилка: файл "${options.input}" не знайдено.`);
  process.exit(1);
}


console.log(`Сервер працює за адресою http://${options.host}:${options.port}/, з файлом ${options.input}`);


const server = http.createServer(async (req, res) => {
  try {

    const url = new URL(req.url, `http://${req.headers.host}`);
    const showDate = url.searchParams.get('date') === 'true';
    const airtimeMin = url.searchParams.get('airtime_min') ? Number(url.searchParams.get('airtime_min')) : 0;

    const data = await fs.readFile(options.input, 'utf-8');
    const lines = data.trim().split('\n');
    const flights = lines.map(line => JSON.parse(line));


    const filteredFlights = flights.filter(f => f.AIR_TIME > airtimeMin);


    const flightsXml = filteredFlights.map(f => {
      const flight = {};
      if (showDate) flight.date = f.FL_DATE;
      flight.air_time = f.AIR_TIME;
      flight.distance = f.DISTANCE;
      return flight;
    });

    const builder = new XMLBuilder({ ignoreAttributes: false, format: true });
    const xmlContent = builder.build({ flights: { flight: flightsXml } });


    res.writeHead(200, { 'Content-Type': 'application/xml' });
    res.end(xmlContent);

  } catch (err) {
    console.error('Помилка обробки запиту:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Сталася помилка на сервері');
  }
});


server.listen(options.port, options.host, () => {
  console.log(`Сервер слухає http://${options.host}:${options.port}/`);
});