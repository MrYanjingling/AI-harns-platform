import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'

import { resolveNodes2DBindings } from '@twin-studio/engine-2d'
import { node2dSchema } from '@twin-studio/schema'

import {
  datasetStreamManager,
  isStreamingDatasetType,
  setDatasetStreamWebSocketFactory,
  type WebSocketLike,
} from '@/api/dataset-stream'

describe('harnsIot dataset multi-device binding & streaming', () => {
  afterEach(() => {
    datasetStreamManager.stopSession()
    setDatasetStreamWebSocketFactory(null)
  })

  it('resolves deviceKey, {{currentDevice}}, __all__ and cross-device expressions from one ThingModel dataset', () => {
    const gaugeChiller1 = node2dSchema.parse({
      id: 'txt-c1',
      name: '1号冷机供水温度',
      type: 'text',
      x: 0,
      y: 0,
      width: 120,
      height: 30,
      text: '--',
      bindings: [
        {
          id: 'b1',
          property: 'text',
          sourceType: 'dataset',
          datasetConfig: {
            items: [
              {
                variate: 'v1',
                datasourceType: 'harnsIot',
                datasetId: 'ds-tm-chiller',
                datasetName: '离心式冷水机组',
                deviceKey: 'chiller_01',
                deviceName: '1#冷水机组',
                fieldKey: 'supplyTemp',
                fieldName: '供水温度',
                valueType: 'number',
              },
            ],
          },
        },
      ],
    })

    const gaugeDynamic = node2dSchema.parse({
      id: 'txt-dyn',
      name: '当前选中冷机温度',
      type: 'text',
      x: 0,
      y: 40,
      width: 120,
      height: 30,
      text: '--',
      bindings: [
        {
          id: 'b2',
          property: 'text',
          sourceType: 'dataset',
          datasetConfig: {
            items: [
              {
                variate: 'v1',
                datasourceType: 'harnsIot',
                datasetId: 'ds-tm-chiller',
                deviceKey: '{{currentDevice}}',
                fieldKey: 'supplyTemp',
                valueType: 'number',
              },
            ],
          },
        },
      ],
    })

    const diffText = node2dSchema.parse({
      id: 'txt-diff',
      name: '两台冷机温差',
      type: 'text',
      x: 0,
      y: 80,
      width: 120,
      height: 30,
      text: '--',
      bindings: [
        {
          id: 'b3',
          property: 'text',
          sourceType: 'dataset',
          datasetConfig: {
            transformEnabled: true,
            transformFunc: 'return (v2 - v1).toFixed(1);',
            items: [
              {
                variate: 'v1',
                datasourceType: 'harnsIot',
                datasetId: 'ds-tm-chiller',
                deviceKey: 'chiller_01',
                fieldKey: 'supplyTemp',
                valueType: 'number',
              },
              {
                variate: 'v2',
                datasourceType: 'harnsIot',
                datasetId: 'ds-tm-chiller',
                deviceKey: 'chiller_02',
                fieldKey: 'supplyTemp',
                valueType: 'number',
              },
            ],
          },
        },
      ],
    })

    const countAllText = node2dSchema.parse({
      id: 'txt-all',
      name: '在线设备总数',
      type: 'text',
      x: 0,
      y: 120,
      width: 120,
      height: 30,
      text: '0',
      bindings: [
        {
          id: 'b4',
          property: 'text',
          sourceType: 'dataset',
          datasetConfig: {
            transformEnabled: true,
            transformFunc: 'return Array.isArray(v1) ? String(v1.length) : "0";',
            items: [
              {
                variate: 'v1',
                datasourceType: 'harnsIot',
                datasetId: 'ds-tm-chiller',
                deviceKey: '__all__',
                fieldKey: '*',
                valueType: 'array',
              },
            ],
          },
        },
      ],
    })

    const runtimePayload = {
      'ds-tm-chiller': {
        supplyTemp: 7.2,
        deviceKey: 'chiller_01',
        _devices: {
          chiller_01: { supplyTemp: 7.2, powerSwitch: true, deviceKey: 'chiller_01' },
          chiller_02: { supplyTemp: 12.5, powerSwitch: false, deviceKey: 'chiller_02' },
        },
        _list: [
          { supplyTemp: 7.2, powerSwitch: true, deviceKey: 'chiller_01' },
          { supplyTemp: 12.5, powerSwitch: false, deviceKey: 'chiller_02' },
        ],
      },
      variables: {
        currentDevice: 'chiller_02',
      },
    }

    const resolved = resolveNodes2DBindings(
      [gaugeChiller1, gaugeDynamic, diffText, countAllText],
      [],
      runtimePayload,
    )
    assert.equal(resolved[0]?.text, '7.2')
    assert.equal(resolved[1]?.text, '12.5')
    assert.equal(resolved[2]?.text, '5.3')
    assert.equal(resolved[3]?.text, '2')
  })

  it('streams harnsIot datasets with initial deviceKeys query and live subscribe_devices updates', () => {
    assert.equal(isStreamingDatasetType('harnsIot'), true)

    class FakeSocket implements WebSocketLike {
      readyState = 0
      onopen: ((ev: unknown) => void) | null = null
      onmessage: ((ev: { data: unknown }) => void) | null = null
      onclose: ((ev: unknown) => void) | null = null
      onerror: ((ev: unknown) => void) | null = null
      sentFrames: Array<Record<string, unknown>> = []
      constructor(public url: string) {}
      openNow() {
        this.readyState = 1
        this.onopen?.({})
      }
      send(data: string) {
        this.sentFrames.push(JSON.parse(data) as Record<string, unknown>)
      }
      close() {
        this.readyState = 3
        this.onclose?.({})
      }
    }

    const sockets: FakeSocket[] = []
    setDatasetStreamWebSocketFactory((url) => {
      const s = new FakeSocket(url)
      sockets.push(s)
      return s
    })

    datasetStreamManager.startSession({})
    datasetStreamManager.connect('ds-tm-chiller', ['chiller_02', 'chiller_01', '{{currentDevice}}'])
    assert.equal(sockets.length, 1)
    assert.match(sockets[0]!.url, /deviceKeys=chiller_01%2Cchiller_02/)

    sockets[0]!.openNow()
    // Updating subscribed devices reuses the open WS and emits subscribe_devices
    datasetStreamManager.connect('ds-tm-chiller', ['chiller_01', 'chiller_03'])
    assert.equal(sockets.length, 1)
    assert.equal(sockets[0]!.sentFrames.length, 1)
    assert.deepEqual(sockets[0]!.sentFrames[0], {
      type: 'subscribe_devices',
      deviceKeys: ['chiller_01', 'chiller_03'],
    })
  })
})
