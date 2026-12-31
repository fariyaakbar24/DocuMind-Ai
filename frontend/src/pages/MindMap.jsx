
import { useState } from "react";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState
} from "@xyflow/react";

import {
  Network,
  Sparkles,
  FileText,
  BookOpen,
  LoaderCircle
} from "lucide-react";

import { apiFetch } from "../api";

import "@xyflow/react/dist/style.css";
import "./MindMap.css";


const colors = [
  "#a78bfa",
  "#6ee7b7",
  "#fcd34d",
  "#93c5fd",
  "#f9a8d4",
  "#67e8f9"
];


function createGraph(items) {

  const nodes = [];
  const edges = [];

  let nextX = 0;


  function layout(item, depth, color) {

    const children = items.filter(
      node => node.parent_id === item.id
    );

    const positions = children.map(
      (child, index) =>
        layout(
          child,
          depth + 1,
          depth === 0
            ? colors[index % colors.length]
            : color
        )
    );


    let x;

    if (positions.length === 0) {

      x = nextX;
      nextX += 250;

    } else {

      x = (
        positions[0] +
        positions[positions.length - 1]
      ) / 2;

    }


    nodes.push({

      id: item.id,

      position: {
        x,
        y: depth * 150
      },

      data: {
        label: item.label,
        description: item.description,
        page: item.page
      },

      style: {

        background: depth === 0
          ? "#30254d"
          : "#1b1d27",

        color: color,

        border: `1.5px solid ${color}`,

        borderRadius: 12,

        padding: 16,

        width: 210,

        fontSize: 14,

        fontWeight: 600,

        overflowWrap: "anywhere"

      }

    });


    if (item.parent_id) {

      edges.push({

        id: `${item.parent_id}-${item.id}`,

        source: item.parent_id,

        target: item.id,

        type: "smoothstep",

        style: {
          stroke: color,
          strokeWidth: 2
        }

      });

    }


    return x;

  }


  const root = items.find(
    item => item.id === "root"
  );


  if (!root) {

    throw new Error("Invalid mind map");

  }


  layout(root, 0, colors[0]);


  return { nodes, edges };

}



function MindMap({ pdfData }) {

  const [topic, setTopic] = useState(
    "Important concepts"
  );

  const [language, setLanguage] = useState(
    "English"
  );

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [title, setTitle] = useState("");

  const [selected, setSelected] = useState(null);

  const [version, setVersion] = useState(0);


  const [nodes, setNodes, onNodesChange] =
    useNodesState([]);


  const [edges, setEdges, onEdgesChange] =
    useEdgesState([]);



  // Generate authenticated mind map

  async function generateMindMap() {

    if (
      !pdfData?.document_id ||
      loading ||
      !topic.trim()
    ) {

      return;

    }


    setLoading(true);

    setError("");


    try {

      const response = await apiFetch(

        "/mindmap",

        {

          method: "POST",

          headers: {

            "Content-Type": "application/json"

          },

          body: JSON.stringify({

            document_id: pdfData.document_id,

            topic: topic.trim(),

            language

          })

        }

      );


      const data = await response.json();


      if (!response.ok) {

        throw new Error(

          typeof data.detail === "string"

            ? data.detail

            : "Mind map generation failed"

        );

      }


      if (!Array.isArray(data.nodes) || !data.nodes.length) {

        throw new Error("No mind map concepts generated.");

      }


      const graph = createGraph(data.nodes);


      setNodes(graph.nodes);

      setEdges(graph.edges);

      setTitle(data.title);


      setSelected(

        graph.nodes.find(

          node => node.id === "root"

        )?.data || null

      );


      setVersion(prev => prev + 1);


    } catch (err) {

      setError(err.message);

    } finally {

      setLoading(false);

    }

  }



  return (

    <div className="mm-page">


      <div className="mm-heading">

        <span>VISUAL LEARNING</span>

        <h1>AI Mind Maps</h1>

        <p>

          Explore concepts and discover
          how ideas connect.

        </p>

      </div>



      <section className="mm-panel">


        <h2>

          <Network size={22} />

          Create a Mind Map

        </h2>


        <div className="mm-document">

          <FileText size={20} />


          <div>

            <small>Active document</small>

            <strong>

              {pdfData?.filename ||
                "No document uploaded"}

            </strong>

          </div>

        </div>



        <div className="mm-form">


          <label>

            Topic

            <input

              value={topic}

              maxLength={300}

              disabled={loading}

              onChange={e =>
                setTopic(e.target.value)
              }

              placeholder="Enter a topic"

            />

          </label>


          <label>

            Language

            <select

              value={language}

              disabled={loading}

              onChange={e =>
                setLanguage(e.target.value)
              }

            >

              <option>English</option>

              <option>Hindi</option>

              <option>Hinglish</option>

            </select>

          </label>


        </div>



        <button

          className="mm-generate"

          onClick={generateMindMap}

          disabled={

            loading ||

            !pdfData?.document_id ||

            !topic.trim()

          }

        >


          {loading ? (

            <>

              <LoaderCircle

                size={19}

                className="mm-spin"

              />

              Generating Mind Map...

            </>

          ) : (

            <>

              <Sparkles size={19} />

              Generate Mind Map

            </>

          )}


        </button>



        {!pdfData && (

          <p className="mm-hint">

            Upload a PDF from the Library first.

          </p>

        )}



        {error && (

          <div className="mm-error">

            {error}

          </div>

        )}


      </section>



      {nodes.length > 0 ? (

        <>


          <div className="mm-result">

            <h2>{title}</h2>

            <p>

              {nodes.length} concepts ·{" "}

              {edges.length} connections

            </p>

          </div>



          <div className="mm-workspace">


            <div className="mm-canvas">


              <ReactFlow

                key={version}

                nodes={nodes}

                edges={edges}

                onNodesChange={onNodesChange}

                onEdgesChange={onEdgesChange}

                onNodeClick={(_, node) =>
                  setSelected(node.data)
                }

                nodesDraggable

                nodesConnectable={false}

                deleteKeyCode={null}

                fitView

                minZoom={0.1}

                maxZoom={2.5}

                colorMode="dark"

              >


                <Background

                  color="#353646"

                  gap={22}

                />


                <Controls

                  showInteractive={false}

                />


                <MiniMap

                  nodeColor="#a78bfa"

                  pannable

                  zoomable

                />


              </ReactFlow>


            </div>



            <aside className="mm-details">


              <h3>

                <BookOpen size={19} />

                Concept Details

              </h3>


              {selected ? (

                <>


                  <h2>{selected.label}</h2>


                  <p>

                    {selected.description}

                  </p>


                  <div className="mm-source">

                    <FileText size={17} />

                    PDF Page {selected.page}

                  </div>


                </>

              ) : (

                <p>Select a concept.</p>

              )}



              <p className="mm-hint">

                Click any node to understand it.

                Drag nodes to rearrange the map.

              </p>


            </aside>


          </div>



          <p className="mm-disclaimer">

            AI-generated content is based on

            retrieved PDF sections.

            Verify important information.

          </p>


        </>

      ) : (

        <div className="mm-empty">


          <Network size={52} />


          <h2>Your knowledge, connected.</h2>


          <p>

            Generate a mind map to visualize

            important concepts.

          </p>


        </div>

      )}


    </div>

  );

}


export default MindMap;
