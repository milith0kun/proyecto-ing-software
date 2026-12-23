'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CabeceraAdminCgb } from '@/components/institucional/CabeceraAdminCgb';
import { PieCgb } from '@/components/institucional/PieCgb';
import {
  consultarCuentasCapacitadores,
  type CuentaCapacitadorCliente,
  solicitarCambioRolCapacitador,
} from '@/lib/capacitadores-cliente';

export default function PanelCapacitadores() {
  const [cuentas, setCuentas] = useState<CuentaCapacitadorCliente[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargarCuentas = async () => {
    setCargando(true);
    try {
      const lista = await consultarCuentasCapacitadores();
      setCuentas(lista);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo conectar con el servidor.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      void cargarCuentas();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const cambiarRol = async (
    cuenta: CuentaCapacitadorCliente,
    nuevoRol: 'CAPACITADOR' | 'COLABORADOR',
  ) => {
    setActualizandoId(cuenta.id);
    setError('');
    setExito('');
    try {
      await solicitarCambioRolCapacitador(cuenta.id, nuevoRol);
      setExito(
        nuevoRol === 'CAPACITADOR'
          ? `Se asignó el rol Capacitador a ${cuenta.name || cuenta.email}.`
          : `Se restableció el rol Colaborador a ${cuenta.name || cuenta.email}.`,
      );
      await cargarCuentas();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al actualizar el rol.');
    } finally {
      setActualizandoId(null);
    }
  };

  return (
    <div className="admin-shell">
      <CabeceraAdminCgb>
        <div className="admin-header__context">
          <span className="indicador-operativo" />
          <span>Gestión de capacitadores</span>
          <Link href="/admin/sesiones" className="boton-secundario boton-secundario--compacto">
            Ir a sesiones
          </Link>
          <Link href="/admin/capacitaciones" className="boton-secundario boton-secundario--compacto">
            Volver a capacitaciones
          </Link>
        </div>
      </CabeceraAdminCgb>

      <main className="panel-admin panel-admin--compact" aria-label="Gestión de capacitadores">
        <section className="tarjeta-cgb">
          <div className="panel-admin__header panel-admin__header--between">
            <div>
              <p className="eyebrow">Roles y mínimo privilegio</p>
              <h1>Asignación de capacitadores</h1>
              <p>
                Designa cuentas activas con el rol Capacitador. Conservan su acceso a Mi Onboarding
                y obtienen acceso exclusivo a las sesiones que se les asignen.
              </p>
            </div>
          </div>

          {error ? (
            <div className="admin-alerta admin-alerta--error" role="alert">
              {error}
            </div>
          ) : null}
          {exito ? (
            <div className="admin-alerta admin-alerta--exito" role="status">
              {exito}
            </div>
          ) : null}

          {cargando ? (
            <p className="mt-4">Cargando cuentas internas...</p>
          ) : (
            <div className="tabla-admin tabla-admin--compact overflow-x-auto mt-4">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#D8E2EE]">
                    <th scope="col" className="py-3 pr-4 font-semibold">Nombre</th>
                    <th scope="col" className="py-3 pr-4 font-semibold">Correo</th>
                    <th scope="col" className="py-3 pr-4 font-semibold">Estado</th>
                    <th scope="col" className="py-3 pr-4 font-semibold">Rol actual</th>
                    <th scope="col" className="py-3 font-semibold">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {cuentas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4">No hay cuentas registradas disponibles.</td>
                    </tr>
                  ) : (
                    cuentas.map((cuenta) => {
                      const esCap = cuenta.role === 'CAPACITADOR';
                      const ocupada = actualizandoId === cuenta.id;
                      return (
                        <tr key={cuenta.id} className="border-b border-[#EEF2F7] last:border-b-0">
                          <td className="py-3 pr-4 align-middle font-medium">{cuenta.name || 'Sin nombre'}</td>
                          <td className="py-3 pr-4 align-middle break-all sm:break-normal">{cuenta.email}</td>
                          <td className="py-3 pr-4 align-middle">
                            <span
                              className={
                                cuenta.activo
                                  ? 'chip-estado chip-estado--completado'
                                  : 'chip-estado chip-estado--pendiente'
                              }
                            >
                              {cuenta.activo ? 'Activa' : 'Inactiva'}
                            </span>
                          </td>
                          <td className="py-3 pr-4 align-middle">{esCap ? 'Capacitador' : 'Colaborador'}</td>
                          <td className="py-3 align-middle">
                            {cuenta.activo ? (
                              <button
                                type="button"
                                className={
                                  esCap
                                    ? 'boton-secundario boton-secundario--compacto'
                                    : 'boton-primario boton-primario--compacto'
                                }
                                disabled={ocupada}
                                onClick={() =>
                                  void cambiarRol(cuenta, esCap ? 'COLABORADOR' : 'CAPACITADOR')
                                }
                              >
                                {ocupada
                                  ? 'Guardando...'
                                  : esCap
                                    ? 'Revocar rol'
                                    : 'Designar capacitador'}
                              </button>
                            ) : (
                              <span>Requiere activar cuenta</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <PieCgb />
    </div>
  );
}
