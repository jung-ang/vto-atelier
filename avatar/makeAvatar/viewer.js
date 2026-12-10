 
 
import {createRoomLighting,roomLightingGLSL} from '../../render/room-lighting.js';

const VS = `#version 300 es
in vec3 position; in vec3 normal; uniform mat4 viewProjection; out vec3 vNormal; out vec3 vWorld;
void main() { vNormal = normal; vWorld = position; gl_Position = viewProjection * vec4(position, 1.0); }`;
const FS = `#version 300 es
precision highp float; in vec3 vNormal; in vec3 vWorld; uniform vec3 colour; uniform vec3 eye; uniform vec2 finish; uniform int materialEnabled; uniform int unifiedLighting; out vec4 fragColour;
${roomLightingGLSL}
vec3 linearColour(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
vec3 displayColour(vec3 c){vec3 v=max(c,vec3(0.));return clamp(mix(v*12.92,1.055*pow(v,vec3(1./2.4))-.055,step(vec3(.0031308),v)),0.,1.);}
void main() {
 vec3 n=normalize(vNormal);
 if(materialEnabled==0){float key=abs(dot(n,normalize(vec3(.45,.75,.55)))),fill=abs(dot(n,normalize(vec3(-.6,.2,-.4))));fragColour=vec4(colour*(.28+.62*key+.22*fill),1.);return;}
  
                                                                                 
 n*=gl_FrontFacing?1.:-1.;
 if(unifiedLighting==1){fragColour=vec4(shadeRoom(colour,n),1.);return;}
 fragColour=vec4(colour*(.35+.65*max(0.,dot(n,normalize(vec3(-.4,.7,1.))))),1.);
}`;
const LINE_VS = `#version 300 es
in vec3 position; uniform mat4 viewProjection; void main() { gl_Position = viewProjection * vec4(position, 1.0); }`;
const LINE_FS = `#version 300 es
precision highp float; uniform vec4 colour; out vec4 fragColour; void main() { fragColour = colour; }`;
function program(graphicsContext, programVs, programFs) {
  const make = (makeType, makeSource) => { const shader = graphicsContext.createShader(makeType); graphicsContext.shaderSource(shader, makeSource); graphicsContext.compileShader(shader); if (!graphicsContext.getShaderParameter(shader, graphicsContext.COMPILE_STATUS)) throw Error(graphicsContext.getShaderInfoLog(shader)); return shader; };
  const program2 = graphicsContext.createProgram(); graphicsContext.attachShader(program2, make(graphicsContext.VERTEX_SHADER, programVs)); graphicsContext.attachShader(program2, make(graphicsContext.FRAGMENT_SHADER, programFs)); graphicsContext.linkProgram(program2); if (!graphicsContext.getProgramParameter(program2, graphicsContext.LINK_STATUS)) throw Error(graphicsContext.getProgramInfoLog(program2)); return program2;
}
function perspective(perspectiveFovy, perspectiveAspect, perspectiveNear, perspectiveFar) { const perspectiveFace = 1 / Math.tan(perspectiveFovy / 2), perspectiveDifference = perspectiveNear - perspectiveFar; return [perspectiveFace / perspectiveAspect, 0, 0, 0, 0, perspectiveFace, 0, 0, 0, 0, (perspectiveFar + perspectiveNear) / perspectiveDifference, -1, 0, 0, 2 * perspectiveFar * perspectiveNear / perspectiveDifference, 0]; }
function lookAt(lookAtEntry, lookAtFraction, lookAtComponentU) {
  const sub = (subFirst, subSecond) => subFirst.map((firstComponent, firstIndex) => firstComponent - subSecond[firstIndex]), cross = (crossFirst, crossSecond) => [crossFirst[1] * crossSecond[2] - crossFirst[2] * crossSecond[1], crossFirst[2] * crossSecond[0] - crossFirst[0] * crossSecond[2], crossFirst[0] * crossSecond[1] - crossFirst[1] * crossSecond[0]], unit = unitFirst => { const unitLower = Math.hypot(...unitFirst); return unitFirst.map(firstComponent => firstComponent / unitLower); }, dot = (dotFirst, dotSecond) => dotFirst[0] * dotSecond[0] + dotFirst[1] * dotSecond[1] + dotFirst[2] * dotSecond[2];
  const lookAtCoordZ = unit(sub(lookAtEntry, lookAtFraction)), lookAtCoordX = unit(cross(lookAtComponentU, lookAtCoordZ)), lookAtCoordY = cross(lookAtCoordZ, lookAtCoordX); return [lookAtCoordX[0], lookAtCoordY[0], lookAtCoordZ[0], 0, lookAtCoordX[1], lookAtCoordY[1], lookAtCoordZ[1], 0, lookAtCoordX[2], lookAtCoordY[2], lookAtCoordZ[2], 0, -dot(lookAtCoordX, lookAtEntry), -dot(lookAtCoordY, lookAtEntry), -dot(lookAtCoordZ, lookAtEntry), 1];
}
const multiply = (multiplyFirst, multiplySecond) => { const multiplyOffset = new Array(16).fill(0); for (let multiplyComponent = 0; multiplyComponent < 4; multiplyComponent++) for (let multiplyResult = 0; multiplyResult < 4; multiplyResult++) for (let multiplyComponentIndex = 0; multiplyComponentIndex < 4; multiplyComponentIndex++) multiplyOffset[4 * multiplyComponent + multiplyResult] += multiplyFirst[4 * multiplyComponentIndex + multiplyResult] * multiplySecond[4 * multiplyComponent + multiplyComponentIndex]; return multiplyOffset; };
export class Viewer {
  constructor(constructorCanvas, {background:constructorBackground = [.11, .13, .16], colour:constructorColour = [.86, .72, .62], gridColour:constructorGridColour = [.45, .5, .58, .35], fitWidth:constructorFitWidth = false, appearance:constructorAppearance = null, lighting:constructorLighting = {enabled:true}} = {}) {
    const context = constructorCanvas.getContext('webgl2', {antialias: true}); if (!context) throw Error('WebGL2 is not available in this browser');
    this.canvas = constructorCanvas; this.gl = context; this.mesh = program(context, VS, FS); this.line = program(context, LINE_VS, LINE_FS);
    this.buffers = {position: context.createBuffer(), normal: context.createBuffer(), index: context.createBuffer()}; this.count = 0; this.lines = new Map();
    this.camera = {yaw: .5, pitch: .12, distance: 3.2, target: [0, 0, 0]}; this.framed = false; this.colour = constructorColour; this.background = constructorBackground; this.gridColour = constructorGridColour; this.fitWidth = constructorFitWidth; this.appearance=constructorAppearance; this.lighting=constructorLighting;
    this.vao = context.createVertexArray(); context.bindVertexArray(this.vao);
    for (const [entryName, dataBuffer] of [['position', this.buffers.position], ['normal', this.buffers.normal]]) { const attribLocation = context.getAttribLocation(this.mesh, entryName); context.bindBuffer(context.ARRAY_BUFFER, dataBuffer); context.enableVertexAttribArray(attribLocation); context.vertexAttribPointer(attribLocation, 3, context.FLOAT, false, 0, 0); }
    context.bindBuffer(context.ELEMENT_ARRAY_BUFFER, this.buffers.index); context.bindVertexArray(null);
    let constructorDrag = null;
    constructorCanvas.addEventListener('pointerdown', viewerEntry => { constructorDrag = {x: viewerEntry.clientX, y: viewerEntry.clientY, pan: viewerEntry.button === 2 || viewerEntry.shiftKey}; constructorCanvas.setPointerCapture(viewerEntry.pointerId); });
    constructorCanvas.addEventListener('pointermove', viewerEntry => { if (!constructorDrag) return; const deltaX = viewerEntry.clientX - constructorDrag.x, deltaY2 = viewerEntry.clientY - constructorDrag.y; constructorDrag.x = viewerEntry.clientX; constructorDrag.y = viewerEntry.clientY; const viewerComponent = this.camera;
      if (constructorDrag.pan) { const viewerSample = viewerComponent.distance * .0015; viewerComponent.target = [viewerComponent.target[0] - Math.cos(viewerComponent.yaw) * deltaX * viewerSample, viewerComponent.target[1] + deltaY2 * viewerSample, viewerComponent.target[2] + Math.sin(viewerComponent.yaw) * deltaX * viewerSample]; }
      else { viewerComponent.yaw -= deltaX * .008; viewerComponent.pitch = Math.max(-1.4, Math.min(1.4, viewerComponent.pitch + deltaY2 * .008)); } this.draw(); });
    constructorCanvas.addEventListener('pointerup', () => { constructorDrag = null; }); constructorCanvas.addEventListener('contextmenu', viewerEntry => viewerEntry.preventDefault());
    constructorCanvas.addEventListener('wheel', viewerEntry => { viewerEntry.preventDefault(); this.camera.distance = Math.max(.5, Math.min(12, this.camera.distance * Math.exp(viewerEntry.deltaY * .001))); this.draw(); }, {passive: false});
    new ResizeObserver(() => this.draw()).observe(constructorCanvas);
  }
  setFaces(localFaces) { const graphicsContext = this.gl; graphicsContext.bindVertexArray(this.vao); graphicsContext.bindBuffer(graphicsContext.ELEMENT_ARRAY_BUFFER, this.buffers.index); graphicsContext.bufferData(graphicsContext.ELEMENT_ARRAY_BUFFER, Uint32Array.from(localFaces), graphicsContext.STATIC_DRAW); graphicsContext.bindVertexArray(null); this.faces = localFaces; this.count = 0; }
  setVertices(localVertices) {
    const graphicsContext = this.gl, verticesFace = this.faces, verticesElementCount = new Float32Array(localVertices.length);
    for (let faceIndex = 0; faceIndex < verticesFace.length; faceIndex += 3) { const verticesFirst = 3 * verticesFace[faceIndex], verticesSecond = 3 * verticesFace[faceIndex + 1], verticesComponent = 3 * verticesFace[faceIndex + 2], verticesUx = localVertices[verticesSecond] - localVertices[verticesFirst], verticesUy = localVertices[verticesSecond + 1] - localVertices[verticesFirst + 1], verticesUz = localVertices[verticesSecond + 2] - localVertices[verticesFirst + 2], velocityX = localVertices[verticesComponent] - localVertices[verticesFirst], velocityY = localVertices[verticesComponent + 1] - localVertices[verticesFirst + 1], velocityZ = localVertices[verticesComponent + 2] - localVertices[verticesFirst + 2], normalX = verticesUy * velocityZ - verticesUz * velocityY, normalY = verticesUz * velocityX - verticesUx * velocityZ, normalZ = verticesUx * velocityY - verticesUy * velocityX;
      for (const verticesIndex of [verticesFirst, verticesSecond, verticesComponent]) { verticesElementCount[verticesIndex] += normalX; verticesElementCount[verticesIndex + 1] += normalY; verticesElementCount[verticesIndex + 2] += normalZ; } }
    graphicsContext.bindBuffer(graphicsContext.ARRAY_BUFFER, this.buffers.position); graphicsContext.bufferData(graphicsContext.ARRAY_BUFFER, localVertices, graphicsContext.DYNAMIC_DRAW); graphicsContext.bindBuffer(graphicsContext.ARRAY_BUFFER, this.buffers.normal); graphicsContext.bufferData(graphicsContext.ARRAY_BUFFER, verticesElementCount, graphicsContext.DYNAMIC_DRAW); this.count = verticesFace.length;
    const verticesLowerBound = [Infinity, Infinity, Infinity], verticesUpperBound = [-Infinity, -Infinity, -Infinity]; for (let vertexIndex = 0; vertexIndex < localVertices.length; vertexIndex++) { const verticesComponentIndex = vertexIndex % 3; verticesLowerBound[verticesComponentIndex] = Math.min(verticesLowerBound[verticesComponentIndex], localVertices[vertexIndex]); verticesUpperBound[verticesComponentIndex] = Math.max(verticesUpperBound[verticesComponentIndex], localVertices[vertexIndex]); }
    this.bounds = {lo:verticesLowerBound, hi:verticesUpperBound}; this.setGrid(verticesLowerBound[1]);
    if (!this.framed) this.frame(); this.draw();
  }
  frame() { if (!this.bounds) return; const {lo:frameLowerBound, hi:frameUpperBound} = this.bounds; this.camera.target = frameLowerBound.map((lowerBoundItem, lowerBoundIndex) => (lowerBoundItem + frameUpperBound[lowerBoundIndex]) / 2); this.camera.distance = Math.max(1, (frameUpperBound[1] - frameLowerBound[1]) * 1.55);
    if (this.fitWidth) { const frameAspect = this.canvas.clientWidth / Math.max(1, this.canvas.clientHeight), spanWidth = (frameUpperBound[0] - frameLowerBound[0]) * Math.cos(.5) + (frameUpperBound[2] - frameLowerBound[2]) * Math.sin(.5); this.camera.distance = Math.max(this.camera.distance, spanWidth * .62 / (Math.tan(.375) * frameAspect) + (frameUpperBound[2] - frameLowerBound[2]) * .5); }
    this.camera.yaw = .5; this.camera.pitch = .12; this.framed = true; this.draw(); }
  setGrid(gridCoordY) { const outputBuffer = []; for (let gridIndex = -10; gridIndex <= 10; gridIndex++) { const gridFirst = gridIndex * .1; outputBuffer.push(gridFirst, gridCoordY, -1, gridFirst, gridCoordY, 1, -1, gridCoordY, gridFirst, 1, gridCoordY, gridFirst); } this.setLines('grid', Float32Array.from(outputBuffer), this.gridColour, true); }
   
  setLines(entryName, linesData, linesColour, linesDepth = false) { const graphicsContext = this.gl; let linesLower = this.lines.get(entryName); if (!linesLower) { linesLower = {buffer: graphicsContext.createBuffer(), vao: graphicsContext.createVertexArray(), visible: true}; graphicsContext.bindVertexArray(linesLower.vao); graphicsContext.bindBuffer(graphicsContext.ARRAY_BUFFER, linesLower.buffer); const attribLocation = graphicsContext.getAttribLocation(this.line, 'position'); graphicsContext.enableVertexAttribArray(attribLocation); graphicsContext.vertexAttribPointer(attribLocation, 3, graphicsContext.FLOAT, false, 0, 0); graphicsContext.bindVertexArray(null); this.lines.set(entryName, linesLower); }
    graphicsContext.bindBuffer(graphicsContext.ARRAY_BUFFER, linesLower.buffer); graphicsContext.bufferData(graphicsContext.ARRAY_BUFFER, linesData, graphicsContext.DYNAMIC_DRAW); Object.assign(linesLower, {count: linesData.length / 3, colour:linesColour, depth:linesDepth}); }
  showLines(entryName, isVisible) { const showLinesLower = this.lines.get(entryName); if (showLinesLower) showLinesLower.visible = isVisible; this.draw(); }
  setAppearance(localAppearance,appearanceLighting=this.lighting){this.appearance=localAppearance;this.lighting=appearanceLighting;this.draw();}
  draw() {
    if (this.pending) return; this.pending = true;
    requestAnimationFrame(() => { this.pending = false; const {gl:graphicsContext, canvas:viewerCanvas} = this, viewerDpr = window.devicePixelRatio || 1, viewerWeight = Math.max(1, Math.round(viewerCanvas.clientWidth * viewerDpr)), viewerHeight = Math.max(1, Math.round(viewerCanvas.clientHeight * viewerDpr));
      if (viewerCanvas.width !== viewerWeight || viewerCanvas.height !== viewerHeight) { viewerCanvas.width = viewerWeight; viewerCanvas.height = viewerHeight; }
      graphicsContext.viewport(0, 0, viewerWeight, viewerHeight); graphicsContext.clearColor(...this.background, 1); graphicsContext.clear(graphicsContext.COLOR_BUFFER_BIT | graphicsContext.DEPTH_BUFFER_BIT); graphicsContext.enable(graphicsContext.DEPTH_TEST);
      const viewerComponent = this.camera, viewerEye = [viewerComponent.target[0] + viewerComponent.distance * Math.cos(viewerComponent.pitch) * Math.sin(viewerComponent.yaw), viewerComponent.target[1] + viewerComponent.distance * Math.sin(viewerComponent.pitch), viewerComponent.target[2] + viewerComponent.distance * Math.cos(viewerComponent.pitch) * Math.cos(viewerComponent.yaw)];
      const viewerVp = multiply(perspective(.75, viewerWeight / viewerHeight, .05, 50), lookAt(viewerEye, viewerComponent.target, [0, 1, 0]));
      const lines = linesDepth => { graphicsContext.useProgram(this.line); graphicsContext.uniformMatrix4fv(graphicsContext.getUniformLocation(this.line, 'viewProjection'), false, viewerVp); for (const valueItem of this.lines.values()) if (valueItem.visible && valueItem.count && valueItem.depth === linesDepth) { graphicsContext.uniform4fv(graphicsContext.getUniformLocation(this.line, 'colour'), valueItem.colour); graphicsContext.bindVertexArray(valueItem.vao); graphicsContext.drawArrays(graphicsContext.LINES, 0, valueItem.count); } };
      graphicsContext.enable(graphicsContext.BLEND); graphicsContext.blendFunc(graphicsContext.SRC_ALPHA, graphicsContext.ONE_MINUS_SRC_ALPHA); lines(true);
      if (this.count) { graphicsContext.useProgram(this.mesh); graphicsContext.uniformMatrix4fv(graphicsContext.getUniformLocation(this.mesh, 'viewProjection'), false, viewerVp); const room=createRoomLighting(this.camera); graphicsContext.uniform3fv(graphicsContext.getUniformLocation(this.mesh,'roomKey'),room.key); graphicsContext.uniform3fv(graphicsContext.getUniformLocation(this.mesh,'roomFill'),room.fill); const viewerFirst=this.appearance; graphicsContext.uniform3fv(graphicsContext.getUniformLocation(this.mesh, 'colour'),viewerFirst?[1,3,5].map(viewerIndex=>parseInt(viewerFirst.color.slice(viewerIndex,viewerIndex+2),16)/255):this.colour);graphicsContext.uniform3fv(graphicsContext.getUniformLocation(this.mesh,'eye'),viewerEye);graphicsContext.uniform2fv(graphicsContext.getUniformLocation(this.mesh,'finish'),viewerFirst?[viewerFirst.roughness,viewerFirst.specular]:[.85,.2]);graphicsContext.uniform1i(graphicsContext.getUniformLocation(this.mesh,'materialEnabled'),viewerFirst?1:0);graphicsContext.uniform1i(graphicsContext.getUniformLocation(this.mesh,'unifiedLighting'),this.lighting?.enabled===true?1:0); graphicsContext.bindVertexArray(this.vao); graphicsContext.drawElements(graphicsContext.TRIANGLES, this.count, graphicsContext.UNSIGNED_INT, 0); }
      graphicsContext.disable(graphicsContext.DEPTH_TEST); lines(false); graphicsContext.disable(graphicsContext.BLEND); graphicsContext.bindVertexArray(null);
      this.onFrame?.(viewerVp);
    });
  }
}
