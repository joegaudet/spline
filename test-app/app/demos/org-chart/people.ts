// The people of the org chart demo: a tree of 31 people in five teams.
import type { Edge, Node } from '@spline-ts/ember'

export interface PersonData extends Record<string, unknown> {
  label: string
  title: string
  team: string
  reports: number
  collapsed?: boolean
}

export type Person = Node<PersonData, 'person'>

const PEOPLE: [id: string, name: string, title: string, team: string, manager?: string][] = [
  ['ceo', 'Ada Moreau', 'Chief executive', 'Office'],
  ['cto', 'Ravi Patel', 'Chief technology officer', 'Engineering', 'ceo'],
  ['cpo', 'Lena Ortiz', 'Chief product officer', 'Product', 'ceo'],
  ['cfo', 'Tom Becker', 'Chief financial officer', 'Finance', 'ceo'],
  ['coo', 'Mei Tanaka', 'Chief operating officer', 'Operations', 'ceo'],
  ['eng1', 'Sam Okafor', 'Head of platform', 'Engineering', 'cto'],
  ['eng2', 'Ines Silva', 'Head of apps', 'Engineering', 'cto'],
  ['eng3', 'Jon Berg', 'Staff engineer', 'Engineering', 'eng1'],
  ['eng4', 'Noor Haddad', 'Site reliability', 'Engineering', 'eng1'],
  ['eng5', 'Kai Weber', 'Data engineer', 'Engineering', 'eng1'],
  ['eng6', 'Ana Costa', 'Ember engineer', 'Engineering', 'eng2'],
  ['eng7', 'Leo Dubois', 'Ember engineer', 'Engineering', 'eng2'],
  ['eng8', 'Yara Nasser', 'Mobile engineer', 'Engineering', 'eng2'],
  ['pm1', 'Omar Ali', 'Product manager', 'Product', 'cpo'],
  ['pm2', 'Eva Novak', 'Product manager', 'Product', 'cpo'],
  ['ux1', 'Mila Rossi', 'Design lead', 'Product', 'cpo'],
  ['ux2', 'Ben Park', 'Product designer', 'Product', 'ux1'],
  ['ux3', 'Zoe Laurent', 'Researcher', 'Product', 'ux1'],
  ['fin1', 'Ali Demir', 'Controller', 'Finance', 'cfo'],
  ['fin2', 'Ruth Cohen', 'Accountant', 'Finance', 'fin1'],
  ['fin3', 'Ivan Petrov', 'Analyst', 'Finance', 'fin1'],
  ['ops1', 'Gina Russo', 'Head of support', 'Operations', 'coo'],
  ['ops2', 'Hugo Lind', 'Head of people', 'Operations', 'coo'],
  ['ops3', 'Tara Singh', 'Support agent', 'Operations', 'ops1'],
  ['ops4', 'Paul Meyer', 'Support agent', 'Operations', 'ops1'],
  ['ops5', 'Iris Wong', 'Recruiter', 'Operations', 'ops2'],
]

export function people(): { nodes: Person[]; edges: Edge[] } {
  const reports = new Map<string, number>()
  for (const [, , , , manager] of PEOPLE)
    if (manager) reports.set(manager, (reports.get(manager) ?? 0) + 1)
  const nodes: Person[] = PEOPLE.map(([id, label, title, team]) => ({
    id,
    type: 'person',
    position: { x: 0, y: 0 },
    data: { label, title, team, reports: reports.get(id) ?? 0 },
    width: 200,
    height: 64,
  }))
  const edges: Edge[] = PEOPLE.filter(p => p[4]).map(([id, , , , manager]) => ({
    id: `${manager}-${id}`,
    source: manager!,
    target: id,
    type: 'smoothstep',
  }))
  return { nodes, edges }
}

/** The ids under `id` in the tree. */
export function descendants(edges: readonly Edge[], id: string): Set<string> {
  const found = new Set<string>()
  const stack = [id]
  while (stack.length > 0) {
    const current = stack.pop()!
    for (const edge of edges) {
      if (edge.source === current && !found.has(edge.target)) {
        found.add(edge.target)
        stack.push(edge.target)
      }
    }
  }
  return found
}
