import { acesso } from "../dados";
import { Formulario } from "../formulario";
export default async function Novo({ searchParams }: { searchParams: Promise<{ erro?: string }> }) { await acesso(true); return <Formulario erro={(await searchParams).erro} />; }
