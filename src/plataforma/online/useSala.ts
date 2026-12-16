import { useCallback, useEffect, useRef, useState } from 'react'
import { JOGOS_CLIENTE } from '../jogos'
import type { Cliente, ErroSala, Servidor } from './protocolo'

export type Sala = Extract<Servidor, { t: 'sala' }>
export type Conexao = 'conectando' | 'conectado' | 'reconectando'
/** além dos erros da sala, o caso em que nem dá para falar com o servidor */
export type ErroConexao = ErroSala | 'servidor'

// sem nunca ter entrado na sala, desiste e avisa em vez de tentar para sempre
const MAX_FALHAS = 4
const MS_LIMITE_CONEXAO = 8000

const CHAVE_ID = 'jogai:id'
const CHAVE_ID_ANTIGA = 'jogai:adivinhai:id'

export function meuId() {
  try {
    const salvo = localStorage.getItem(CHAVE_ID) ?? localStorage.getItem(CHAVE_ID_ANTIGA)
    if (salvo) {
      localStorage.setItem(CHAVE_ID, salvo)
      return salvo
    }
  } catch {
    // sem armazenamento: o id vale só nesta sessão
  }
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  try {
    localStorage.setItem(CHAVE_ID, id)
  } catch {
    // ignorado
  }
  return id
}

export async function criarSala(jogo: string): Promise<string> {
  const r = await fetch('/api/sala', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jogo }) })
  if (!r.ok) throw new Error('falha ao criar sala')
  return ((await r.json()) as { codigo: string }).codigo
}

// Mantém a conexão com a sala e reconecta sozinho se cair (ex.: celular bloqueou a tela).
export function useSala(codigo: string, nome: string) {
  const [sala, setSala] = useState<Sala | null>(null)
  // instante (relógio local) em que a jogada automática acontece
  const [fimEm, setFimEm] = useState<number | null>(null)
  const [conexao, setConexao] = useState<Conexao>('conectando')
  const [erro, setErro] = useState<ErroConexao | null>(null)
  const [vez, setVez] = useState(0)
  const wsRef = useRef<WebSocket | null>(null)
  const nomeRef = useRef(nome)
  useEffect(() => {
    nomeRef.current = nome
  }, [nome])
  const encerrado = useRef(false)
  const jogoRef = useRef<string | null>(null)

  useEffect(() => {
    encerrado.current = false
    jogoRef.current = null
    let tentativa = 0
    let falhas = 0
    let entrou = false
    let limite: ReturnType<typeof setTimeout> | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let ping: ReturnType<typeof setInterval> | undefined

    const conectar = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${location.host}/api/sala/${codigo}/ws`)
      wsRef.current = ws
      clearTimeout(limite)
      if (!entrou) limite = setTimeout(() => ws.close(), MS_LIMITE_CONEXAO)
      ws.onopen = () => {
        tentativa = 0
        const msg: Cliente = { t: 'entrar', id: meuId(), nome: nomeRef.current }
        ws.send(JSON.stringify(msg))
        clearInterval(ping)
        ping = setInterval(() => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'ping' } satisfies Cliente)), 25000)
      }
      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data as string) as Servidor
        if (msg.t === 'sala') {
          entrou = true
          clearTimeout(limite)
          // assim que a sala diz qual é o jogo, envia o que este aparelho já viu dele
          if (!jogoRef.current) {
            jogoRef.current = msg.jogo
            const lista = JOGOS_CLIENTE[msg.jogo]?.lerVistas().slice(-200) ?? []
            ws.send(JSON.stringify({ t: 'vistas', lista } satisfies Cliente))
          }
          setSala(msg)
          setFimEm(msg.restante === null ? null : Date.now() + msg.restante)
          setConexao('conectado')
        } else if (msg.t === 'erro') {
          encerrado.current = true
          setErro(msg.erro)
        }
      }
      ws.onclose = (e) => {
        clearInterval(ping)
        if (encerrado.current || wsRef.current !== ws) return
        // 4001: outra aba assumiu o lugar; não disputar a conexão
        if (e.code === 4001) {
          encerrado.current = true
          setErro('invalido')
          return
        }
        if (!entrou && ++falhas >= MAX_FALHAS) {
          encerrado.current = true
          setErro('servidor')
          return
        }
        setConexao('reconectando')
        timer = setTimeout(conectar, Math.min(8000, 800 * 2 ** tentativa++))
      }
    }
    conectar()

    return () => {
      encerrado.current = true
      clearTimeout(timer)
      clearTimeout(limite)
      clearInterval(ping)
      wsRef.current?.close()
      wsRef.current = null
    }
  }, [codigo, vez])

  const sair = useCallback(() => {
    encerrado.current = true
    const ws = wsRef.current
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'sair' } satisfies Cliente))
    else ws?.close()
  }, [])

  const tentarDeNovo = useCallback(() => {
    setErro(null)
    setConexao('conectando')
    setVez((n) => n + 1)
  }, [])

  const enviar = useCallback((msg: Cliente) => {
    const ws = wsRef.current
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg))
  }, [])

  return { sala, fimEm, conexao, erro, sair, enviar, tentarDeNovo }
}
