import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import { Flow, Handle, type Edge, type Node, type NodeProps } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

// #region card-node
type Person = Node<{ name: string; role: string; initials: string }, 'person'>

const PersonCard: TOC<{ Args: NodeProps<Person> }> = <template>
  <Handle @type='target' @position='top' />
  <div class='person-card {{if @selected "person-card-selected"}}'>
    <span class='person-avatar' aria-hidden='true'>{{@data.initials}}</span>
    <span>
      <strong>{{@data.name}}</strong>
      <span class='person-role'>{{@data.role}}</span>
    </span>
  </div>
  <Handle @type='source' @position='bottom' />
</template>

const nodeTypes = { person: PersonCard }
// #endregion

const person = (id: string, name: string, role: string, x: number, y: number): Person => ({
  id,
  type: 'person',
  position: { x, y },
  data: { name, role, initials: name.slice(0, 1) },
  ariaLabel: `${name}, ${role}`,
})

const VIEWPORT = { x: 40, y: 24, zoom: 1 }

export default class CustomNode extends Component {
  @tracked nodes: Person[] = [
    person('ada', 'Ada', 'Lead', 160, 0),
    person('ben', 'Ben', 'Design', 0, 140),
    person('cy', 'Cy', 'Build', 320, 140),
  ]

  edges: Edge[] = [
    { id: 'ada-ben', source: 'ada', target: 'ben', type: 'smoothstep' },
    { id: 'ada-cy', source: 'ada', target: 'cy', type: 'smoothstep' },
  ]

  onNodesChange = (changes: NodeChange<Person>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Team'
      />
    </div>
  </template>
}
