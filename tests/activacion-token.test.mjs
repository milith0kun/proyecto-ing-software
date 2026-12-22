import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import {
  crearServicioActivacionCuenta,
  ErrorActivacionCuenta,
  validarPoliticaContrasena,
  hashTokenActivacion,
  calcularExpiracion48h,
  evaluarFortalezaContrasena,
} from '../src/lib/activacion-cuenta.ts';
import { manejarPutActivacion } from '../src/lib/activacion-http.ts';

function crearRepositorioActivacionEnMemoria({
  ahora = new Date('2026-11-17T16:00:00Z'),
  tokenPlanoValido = 'token-secreto-colaborador-123',
  tokenExpirado = 'token-expirado-48h-999',
} = {}) {
  const registros = [
    {
      colaboradorId: 'col-1',
      userId: 'usr-1',
      nombre: 'Ana Torres',
      email: 'ana.torres@cgb.latam',
      estadoColaborador: 'PENDIENTE_ACTIVACION',
      puestoNombre: 'Backend Node.js',
      rutaNombre: 'Onboarding Backend Node.js',
      userActivo: false,
      passwordHash: null,
      tokenActivacionHash: hashTokenActivacion(tokenPlanoValido),
      tokenExpiraEn: new Date(ahora.getTime() + 1000 * 60 * 60 * 24), // +24h (vigente dentro de 48h)
    },
    {
      colaboradorId: 'col-2',
      userId: 'usr-2',
      nombre: 'Luis Vega',
      email: 'luis.vega@cgb.latam',
      estadoColaborador: 'PENDIENTE_ACTIVACION',
      puestoNombre: 'QA Engineer',
      rutaNombre: 'Onboarding QA',
      userActivo: false,
      passwordHash: null,
      tokenActivacionHash: hashTokenActivacion(tokenExpirado),
      tokenExpiraEn: new Date(ahora.getTime() - 1000 * 60), // vencido hace 1 min
    },
  ];

  return {
    registros,
    async buscarPorTokenHash(tokenHash) {
      const reg = registros.find(r => r.tokenActivacionHash === tokenHash);
      return reg ? structuredClone(reg) : null;
    },
    async buscarPorEmail(email) {
      const reg = registros.find(r => r.email === email);
      return reg ? structuredClone(reg) : null;
    },
    async consumirTokenYActivar({ colaboradorId, userId, tokenHash, passwordHash, ahora: fecha }) {
      const reg = registros.find(
        r =>
          r.colaboradorId === colaboradorId &&
          r.userId === userId &&
          r.tokenActivacionHash === tokenHash &&
          r.tokenExpiraEn !== null &&
          r.tokenExpiraEn.getTime() > fecha.getTime(),
      );
      if (!reg) return false;
      reg.estadoColaborador = 'ACTIVO';
      reg.userActivo = true;
      reg.passwordHash = passwordHash;
      reg.tokenActivacionHash = null;
      reg.tokenExpiraEn = null;
      return true;
    },
    async actualizarTokenReenvio(datos) {
      const { colaboradorId, tokenHash, expiraEn } = datos;
      assert.equal('enlaceActivacion' in datos, false);
      const reg = registros.find(r => r.colaboradorId === colaboradorId);
      if (!reg) return false;
      reg.tokenActivacionHash = tokenHash;
      reg.tokenExpiraEn = expiraEn;
      return true;
    },
    sesiones: [],
    async crearSesion(sesion) {
      this.sesiones.push(sesion);
    },
  };
}

const hashearClaveFalso = async clave => `hash:${clave}`;

test('HU-010 CA-01: valida token vigente y devuelve datos pre-cargados del colaborador sin exponer secretos', async () => {
  const ahora = new Date('2026-11-17T16:00:00Z');
  const repo = crearRepositorioActivacionEnMemoria({ ahora });
  const servicio = crearServicioActivacionCuenta(repo, hashearClaveFalso);

  const info = await servicio.validarToken('token-secreto-colaborador-123', ahora);

  assert.equal(info.nombre, 'Ana Torres');
  assert.equal(info.email, 'ana.torres@cgb.latam');
  assert.equal(info.puestoNombre, 'Backend Node.js');
  assert.equal(info.rutaNombre, 'Onboarding Backend Node.js');
  assert.equal('passwordHash' in info, false);
  assert.equal('tokenActivacionHash' in info, false);
});

test('HU-010 CA-02: exige política segura de contraseña (mínimo 8 caracteres, número y símbolo)', () => {
  assert.equal(validarPoliticaContrasena('abc123!').valido, false); // < 8 chars
  assert.equal(validarPoliticaContrasena('SoloLetras!').valido, false); // sin número
  assert.equal(validarPoliticaContrasena('SinSimbolo123').valido, false); // sin símbolo
  assert.equal(validarPoliticaContrasena('ClaveSegura1!').valido, true);
});

test('HU-010 CA-02 & CA-04: activa la cuenta, consume el token (uso único) y retorna destino al onboarding', async () => {
  const ahora = new Date('2026-11-17T16:00:00Z');
  const repo = crearRepositorioActivacionEnMemoria({ ahora });
  const servicio = crearServicioActivacionCuenta(repo, hashearClaveFalso);

  const resultado = await servicio.activarCuenta(
    { token: 'token-secreto-colaborador-123', contrasena: 'MiClave2026!' },
    ahora,
  );

  assert.equal(resultado.activada, true);
  assert.equal(resultado.usuario.id, 'usr-1');
  assert.equal(resultado.usuario.role, 'COLABORADOR');
  assert.equal(resultado.redireccion, '/colaborador');
  assert.equal(repo.registros[0].estadoColaborador, 'ACTIVO');
  assert.equal(repo.registros[0].userActivo, true);
  assert.equal(repo.registros[0].tokenActivacionHash, null);

  // Reutilizar el mismo token debe fallar (uso único)
  await assert.rejects(
    () => servicio.activarCuenta({ token: 'token-secreto-colaborador-123', contrasena: 'OtraClave2026!' }, ahora),
    error => error instanceof ErrorActivacionCuenta && error.codigo === 'TOKEN_INVALIDO_O_EXPIRADO',
  );
});

test('HU-010 CA-03: rechaza tokens expirados (>48h) o alterados y permite solicitar nuevo enlace', async () => {
  const ahora = new Date('2026-11-17T16:00:00Z');
  const expira48 = calcularExpiracion48h(ahora);
  assert.equal(expira48.getTime() - ahora.getTime(), 1000 * 60 * 60 * 48);

  const correosEnviados = [];
  const repo = crearRepositorioActivacionEnMemoria({ ahora });
  const servicio = crearServicioActivacionCuenta(repo, hashearClaveFalso, async invitacion => {
    correosEnviados.push(invitacion);
  });

  await assert.rejects(
    () => servicio.validarToken('token-expirado-48h-999', ahora),
    error => error instanceof ErrorActivacionCuenta && error.codigo === 'TOKEN_INVALIDO_O_EXPIRADO',
  );

  await assert.rejects(
    () => servicio.validarToken('token-alterado-xyz', ahora),
    error => error instanceof ErrorActivacionCuenta && error.codigo === 'TOKEN_INVALIDO_O_EXPIRADO',
  );

  const reenvio = await servicio.solicitarNuevoEnlace(
    'luis.vega@cgb.latam',
    ahora,
    'https://app.cgb.latam',
  );
  assert.equal(reenvio.enviado, true);
  assert.ok(reenvio.tokenNuevo);
  assert.equal(repo.registros[1].tokenActivacionHash, hashTokenActivacion(reenvio.tokenNuevo));
  assert.equal(repo.registros[1].tokenExpiraEn?.getTime(), expira48.getTime());
  assert.equal(correosEnviados.length, 1);
  assert.equal(correosEnviados[0].email, 'luis.vega@cgb.latam');
  assert.equal(
    correosEnviados[0].enlaceActivacion,
    `https://app.cgb.latam/activar-cuenta?token=${encodeURIComponent(reenvio.tokenNuevo)}`,
  );
});

test('HU-010 T3 REFACTOR: evalúa fortaleza visual de contraseña (débil, media y fuerte)', () => {
  const debil = evaluarFortalezaContrasena('abc');
  assert.equal(debil.nivel, 'DEBIL');
  assert.equal(debil.porcentaje, 0);

  const media = evaluarFortalezaContrasena('clave123!');
  assert.equal(media.nivel, 'MEDIA');
  assert.equal(media.porcentaje, 75);

  const fuerte = evaluarFortalezaContrasena('ClaveSegura1!');
  assert.equal(fuerte.nivel, 'FUERTE');
  assert.equal(fuerte.porcentaje, 100);
});

test('HU-010: registra sesión persistida vía repositorio sin exponer token plano en BD', async () => {
  const ahora = new Date('2026-11-17T16:00:00Z');
  const repo = crearRepositorioActivacionEnMemoria({ ahora });
  const servicio = crearServicioActivacionCuenta(repo, hashearClaveFalso);

  const reenvio = await servicio.solicitarNuevoEnlace(
    'luis.vega@cgb.latam',
    ahora,
    'https://app.cgb.latam',
  );
  assert.notEqual(repo.registros[1].tokenActivacionHash, reenvio.tokenNuevo);
  assert.equal('enlaceActivacion' in repo.registros[1], false);

  const expiraEn = new Date('2026-11-18T00:00:00Z');
  const sesionId = await servicio.registrarSesion('usr-1', expiraEn);
  assert.ok(sesionId);
  assert.equal(repo.sesiones.length, 1);
  assert.equal(repo.sesiones[0].usuarioId, 'usr-1');
});

test('HU-010 CA-03 HTTP: PUT /api/auth/activar envía exactamente 1 correo con APP_URL y responde neutro si no existe o está activo', async () => {
  const ahora = new Date('2026-11-17T16:00:00Z');
  const repo = crearRepositorioActivacionEnMemoria({ ahora });
  repo.registros.push({
    colaboradorId: 'col-3',
    userId: 'usr-3',
    nombre: 'Carla Activa',
    email: 'carla.activa@cgb.latam',
    estadoColaborador: 'ACTIVO',
    puestoNombre: 'QA Engineer',
    rutaNombre: 'Onboarding QA',
    userActivo: true,
    passwordHash: 'hash:existente',
    tokenActivacionHash: null,
    tokenExpiraEn: null,
  });

  const correos = [];
  const servicio = crearServicioActivacionCuenta(repo, hashearClaveFalso, async invitacion => {
    correos.push(invitacion);
  });

  const appUrlAnterior = process.env.APP_URL;
  process.env.APP_URL = 'https://portal.cgb.latam/';

  try {
    const crearPut = email =>
      new NextRequest('http://localhost:3000/api/auth/activar', {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          host: 'localhost:3000',
        },
        body: JSON.stringify({ email }),
      });

    // 1. Cuenta pendiente: envía exactamente 1 correo usando APP_URL (ignora solicitud.nextUrl.origin)
    const resPendiente = await manejarPutActivacion(crearPut('luis.vega@cgb.latam'), servicio);
    const bodyPendiente = await resPendiente.json();
    assert.equal(resPendiente.status, 200);
    assert.equal(bodyPendiente.ok, true);
    assert.equal(correos.length, 1);
    assert.equal(correos[0].email, 'luis.vega@cgb.latam');
    assert.equal(correos[0].nombre, 'Luis Vega');
    assert.ok(correos[0].enlaceActivacion.startsWith('https://portal.cgb.latam/activar-cuenta?token='));
    assert.equal(correos[0].enlaceActivacion.includes('localhost:3000'), false);

    // 2. Correo inexistente: misma respuesta neutra y 0 correos adicionales
    const resInexistente = await manejarPutActivacion(crearPut('noexiste@cgb.latam'), servicio);
    const bodyInexistente = await resInexistente.json();
    assert.equal(resInexistente.status, 200);
    assert.deepEqual(bodyInexistente, bodyPendiente);
    assert.equal(correos.length, 1);

    // 3. Cuenta ya activa: misma respuesta neutra y 0 correos adicionales
    const resActiva = await manejarPutActivacion(crearPut('carla.activa@cgb.latam'), servicio);
    const bodyActiva = await resActiva.json();
    assert.equal(resActiva.status, 200);
    assert.deepEqual(bodyActiva, bodyPendiente);
    assert.equal(correos.length, 1);

    // 4. Sin APP_URL: falla controlado (503) sin enviar correo ni alterar el hash guardado
    const hashPrevio = repo.registros[1].tokenActivacionHash;
    delete process.env.APP_URL;
    const resSinAppUrl = await manejarPutActivacion(crearPut('luis.vega@cgb.latam'), servicio);
    assert.equal(resSinAppUrl.status, 503);
    assert.equal(correos.length, 1);
    assert.equal(repo.registros[1].tokenActivacionHash, hashPrevio);
  } finally {
    if (appUrlAnterior === undefined) {
      delete process.env.APP_URL;
    } else {
      process.env.APP_URL = appUrlAnterior;
    }
  }
});

test('HU-010 CA-02/CA-03 límites: contraseña de exactamente 8 caracteres es válida y de 7 no', () => {
  assert.equal(validarPoliticaContrasena('Abcdef1!').valido, true); // 8 caracteres
  assert.equal(validarPoliticaContrasena('Abcde1!').valido, false); // 7 caracteres
});

test('HU-010 CA-03 límites: el token vale hasta el último milisegundo y vence en el instante exacto', async () => {
  const ahora = new Date('2026-11-17T16:00:00Z');

  const vigente = crearRepositorioActivacionEnMemoria({ ahora });
  vigente.registros[0].tokenExpiraEn = new Date(ahora.getTime() + 1); // le queda 1 ms
  const info = await crearServicioActivacionCuenta(vigente, hashearClaveFalso).validarToken(
    'token-secreto-colaborador-123',
    ahora,
  );
  assert.equal(info.email, 'ana.torres@cgb.latam');

  const enElLimite = crearRepositorioActivacionEnMemoria({ ahora });
  enElLimite.registros[0].tokenExpiraEn = new Date(ahora.getTime()); // vence justo ahora
  await assert.rejects(
    () =>
      crearServicioActivacionCuenta(enElLimite, hashearClaveFalso).validarToken(
        'token-secreto-colaborador-123',
        ahora,
      ),
    ErrorActivacionCuenta,
  );
});
